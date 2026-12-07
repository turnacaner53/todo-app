import { useEffect, useSyncExternalStore } from "react"
import type { Table } from "dexie"

import { db } from "./db"
import { isWithinRetention } from "./trash"
import type {
  Note,
  Priority,
  TaskList,
  Todo,
  TrashedNote,
  TrashedTaskList,
  TrashedTodo,
} from "./types"

const EMPTY_LISTS: TaskList[] = []
const EMPTY_NOTES: Note[] = []
const EMPTY_TRASH: TrashedTodo[] = []
const EMPTY_LIST_TRASH: TrashedTaskList[] = []
const EMPTY_NOTE_TRASH: TrashedNote[] = []
const EMPTY_IDS: string[] = []

const listeners = new Set<() => void>()
let listsSnapshot: TaskList[] = EMPTY_LISTS
let notesSnapshot: Note[] = EMPTY_NOTES
let trashSnapshot: TrashedTodo[] = EMPTY_TRASH
let listTrashSnapshot: TrashedTaskList[] = EMPTY_LIST_TRASH
let noteTrashSnapshot: TrashedNote[] = EMPTY_NOTE_TRASH
let listOrderSnapshot: string[] = EMPTY_IDS
let noteOrderSnapshot: string[] = EMPTY_IDS
let hydrated = false
let hydrateError: string | null = null
let hydratePromise: Promise<void> | null = null
let writeQueue: Promise<unknown> = Promise.resolve()

function notify() {
  listeners.forEach((listener) => listener())
}

function enqueue(fn: () => Promise<unknown>) {
  if (hydrateError) return
  writeQueue = writeQueue
    .then(fn)
    .catch((error) => console.error("todo-app-2: write failed", error))
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function persistTable<T extends { id: string }>(
  table: Table<T, string>,
  next: T[]
) {
  enqueue(async () => {
    const ids = new Set(next.map((item) => item.id))
    const stale = (await table.toArray()).filter((item) => !ids.has(item.id))
    if (stale.length > 0) {
      await table.bulkDelete(stale.map((item) => item.id))
    }
    await table.bulkPut(next)
  })
}

function persistMeta(key: string, value: string) {
  enqueue(async () => {
    await db.meta.put({ key, value })
  })
}

function normalizeTodo(todo: Todo): Todo {
  return {
    ...todo,
    completedAt:
      typeof todo.completedAt === "number"
        ? todo.completedAt
        : todo.completed
          ? 0
          : null,
    dueDate: typeof todo.dueDate === "number" ? todo.dueDate : null,
    priority: todo.priority ?? "none",
  }
}

function normalizeList(list: TaskList): TaskList {
  return {
    ...list,
    color: typeof list.color === "string" && list.color ? list.color : null,
    todos: list.todos.map(normalizeTodo),
  }
}

function normalizeNote(note: Note): Note {
  return {
    ...note,
    color: typeof note.color === "string" && note.color ? note.color : null,
  }
}

function parseIds(entry: { value: string } | undefined): string[] {
  if (!entry) return []
  try {
    const parsed: unknown = JSON.parse(entry.value)
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : []
  } catch {
    return []
  }
}

function orderIds<T extends { id: string; createdAt: number }>(
  items: T[],
  meta: string[]
): string[] {
  const known = new Set(items.map((item) => item.id))
  const seen = meta.filter((id) => known.has(id))
  const rest = items
    .filter((item) => !seen.includes(item.id))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((item) => item.id)
  return [...seen, ...rest]
}

function sortByIds<T extends { id: string; createdAt: number }>(
  items: T[],
  order: string[]
): T[] {
  const index = new Map(order.map((id, i) => [id, i]))
  const last = Number.MAX_SAFE_INTEGER
  return [...items].sort(
    (a, b) => (index.get(a.id) ?? last) - (index.get(b.id) ?? last)
  )
}

function makeList(title: string): TaskList {
  return { id: newId(), title, color: null, createdAt: Date.now(), todos: [] }
}

function makeNote(title: string): Note {
  return {
    id: newId(),
    title,
    content: "",
    color: null,
    createdAt: Date.now(),
  }
}

async function doHydrate() {
  try {
    const now = Date.now()
    const [
      rawLists,
      rawNotes,
      rawTrash,
      rawListTrash,
      rawNoteTrash,
      listOrderEntry,
      noteOrderEntry,
    ] = await Promise.all([
      db.lists.toArray(),
      db.notes.toArray(),
      db.trash.toArray(),
      db.listTrash.toArray(),
      db.noteTrash.toArray(),
      db.meta.get("list-order"),
      db.meta.get("note-order"),
    ])
    listsSnapshot = sortByIds(
      rawLists.map(normalizeList),
      parseIds(listOrderEntry)
    )
    notesSnapshot = sortByIds(rawNotes.map(normalizeNote), parseIds(noteOrderEntry))
    trashSnapshot = rawTrash.filter((t) => isWithinRetention(t.deletedAt, now))
    listTrashSnapshot = rawListTrash.filter((l) =>
      isWithinRetention(l.deletedAt, now)
    )
    noteTrashSnapshot = rawNoteTrash.filter((n) =>
      isWithinRetention(n.deletedAt, now)
    )
    if (listsSnapshot.length === 0) {
      const seed = makeList("My tasks")
      listsSnapshot = [seed]
      enqueue(() => db.lists.bulkPut(listsSnapshot))
    }
    listOrderSnapshot = orderIds(listsSnapshot, parseIds(listOrderEntry))
    noteOrderSnapshot = orderIds(notesSnapshot, parseIds(noteOrderEntry))
  } catch (error) {
    // Never seed an empty workspace on a read failure: a later write would
    // bulk-delete real rows. Stay unhydrated, surface the error, block writes.
    hydrateError = error instanceof Error ? error.message : String(error)
    console.error("todo-app-2: hydrate failed", error)
    notify()
    return
  }
  hydrated = true
  notify()
}

function hydrate(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  if (hydrated) return Promise.resolve()
  if (!hydratePromise) hydratePromise = doHydrate()
  return hydratePromise
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function useStore<T>(get: () => T, getServer: () => T): T {
  const value = useSyncExternalStore(subscribe, get, getServer)
  useEffect(() => {
    void hydrate()
  }, [])
  return value
}

function updateLists(next: TaskList[]) {
  listsSnapshot = next
  persistTable(db.lists, next)
  notify()
}

function updateNotes(next: Note[]) {
  notesSnapshot = next
  persistTable(db.notes, next)
  notify()
}

function updateList(listId: string, fn: (list: TaskList) => TaskList) {
  updateLists(listsSnapshot.map((l) => (l.id === listId ? fn(l) : l)))
}

function updateNote(noteId: string, fn: (note: Note) => Note) {
  updateNotes(notesSnapshot.map((n) => (n.id === noteId ? fn(n) : n)))
}

function appendOrder(kind: "list" | "note", id: string) {
  if (kind === "list") {
    listOrderSnapshot = [...listOrderSnapshot, id]
    persistMeta("list-order", JSON.stringify(listOrderSnapshot))
  } else {
    noteOrderSnapshot = [...noteOrderSnapshot, id]
    persistMeta("note-order", JSON.stringify(noteOrderSnapshot))
  }
}

export function useStoreHydrated(): boolean {
  return useStore(
    () => hydrated,
    () => false
  )
}

export function useStoreError(): string | null {
  return useStore(
    () => hydrateError,
    () => null
  )
}

export function useLists(): TaskList[] {
  return useStore(
    () => listsSnapshot,
    () => EMPTY_LISTS
  )
}

export function useNotes(): Note[] {
  return useStore(
    () => notesSnapshot,
    () => EMPTY_NOTES
  )
}

export function useTrash(): TrashedTodo[] {
  return useStore(
    () => trashSnapshot,
    () => EMPTY_TRASH
  )
}

export function useListTrash(): TrashedTaskList[] {
  return useStore(
    () => listTrashSnapshot,
    () => EMPTY_LIST_TRASH
  )
}

export function useNoteTrash(): TrashedNote[] {
  return useStore(
    () => noteTrashSnapshot,
    () => EMPTY_NOTE_TRASH
  )
}

export function createList(title: string): string {
  const list = makeList(title)
  updateLists([...listsSnapshot, list])
  appendOrder("list", list.id)
  return list.id
}

export function renameList(id: string, title: string): void {
  updateList(id, (l) => ({ ...l, title }))
}

export function setListColor(id: string, color: string | null): void {
  updateList(id, (l) => ({ ...l, color }))
}

export function deleteListToTrash(id: string): string | null {
  const list = listsSnapshot.find((l) => l.id === id)
  if (!list) return null
  const entry: TrashedTaskList = { ...list, deletedAt: Date.now() }
  listTrashSnapshot = [entry, ...listTrashSnapshot]
  persistTable(db.listTrash, listTrashSnapshot)
  listOrderSnapshot = listOrderSnapshot.filter((listId) => listId !== id)
  persistMeta("list-order", JSON.stringify(listOrderSnapshot))
  updateLists(listsSnapshot.filter((l) => l.id !== id))
  return entry.id
}

export function restoreTrashedList(trashId: string): void {
  const entry = listTrashSnapshot.find((l) => l.id === trashId)
  if (!entry) return
  const list = { ...entry }
  delete (list as Partial<TrashedTaskList>).deletedAt
  listTrashSnapshot = listTrashSnapshot.filter((l) => l.id !== trashId)
  persistTable(db.listTrash, listTrashSnapshot)
  updateLists([...listsSnapshot, normalizeList(list)])
  appendOrder("list", list.id)
}

export function purgeTrashedList(trashId: string): void {
  listTrashSnapshot = listTrashSnapshot.filter((l) => l.id !== trashId)
  persistTable(db.listTrash, listTrashSnapshot)
  notify()
}

export function emptyListTrash(): void {
  listTrashSnapshot = EMPTY_LIST_TRASH
  persistTable(db.listTrash, [])
  notify()
}

export function setListOrder(ids: string[]): void {
  listOrderSnapshot = orderIds(listsSnapshot, ids)
  listsSnapshot = sortByIds(listsSnapshot, listOrderSnapshot)
  persistTable(db.lists, listsSnapshot)
  persistMeta("list-order", JSON.stringify(listOrderSnapshot))
  notify()
}

export function addTodo(listId: string, title: string): void {
  const todo: Todo = {
    id: newId(),
    title,
    completed: false,
    completedAt: null,
    createdAt: Date.now(),
    dueDate: null,
    priority: "none",
  }
  updateList(listId, (l) => ({ ...l, todos: [todo, ...l.todos] }))
}

export function toggleTodo(listId: string, todoId: string): void {
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.map((t) =>
      t.id === todoId
        ? {
            ...t,
            completed: !t.completed,
            completedAt: t.completed ? null : Date.now(),
          }
        : t
    ),
  }))
}

export function renameTodo(listId: string, todoId: string, title: string): void {
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.map((t) => (t.id === todoId ? { ...t, title } : t)),
  }))
}

export function deleteTodoToTrash(listId: string, todoId: string): string | null {
  const list = listsSnapshot.find((l) => l.id === listId)
  const todo = list?.todos.find((t) => t.id === todoId)
  if (!todo) return null
  const entry: TrashedTodo = { ...todo, listId, deletedAt: Date.now() }
  trashSnapshot = [entry, ...trashSnapshot]
  persistTable(db.trash, trashSnapshot)
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.filter((t) => t.id !== todoId),
  }))
  return entry.id
}

export function setTodosOrder(listId: string, ids: string[]): void {
  updateList(listId, (l) => {
    const wanted = new Set(ids)
    const byId = new Map(l.todos.map((t) => [t.id, t]))
    const queue = ids
      .map((id) => byId.get(id))
      .filter((t): t is Todo => Boolean(t))
    let i = 0
    return {
      ...l,
      todos: l.todos.map((t) => (wanted.has(t.id) ? (queue[i++] ?? t) : t)),
    }
  })
}

export function moveTodo(
  listId: string,
  draggedId: string,
  targetId: string,
  placeAfter: boolean
): void {
  if (draggedId === targetId) return
  updateList(listId, (l) => {
    const from = l.todos.findIndex((t) => t.id === draggedId)
    if (from === -1) return l
    const todos = [...l.todos]
    const [item] = todos.splice(from, 1)
    let to = todos.findIndex((t) => t.id === targetId)
    if (to === -1) return l
    if (placeAfter) to += 1
    todos.splice(to, 0, item)
    return { ...l, todos }
  })
}

export function setTodoDue(
  listId: string,
  todoId: string,
  due: number | null
): void {
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.map((t) => (t.id === todoId ? { ...t, dueDate: due } : t)),
  }))
}

export function setTodoPriority(
  listId: string,
  todoId: string,
  priority: Priority
): void {
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.map((t) =>
      t.id === todoId ? { ...t, priority } : t
    ),
  }))
}

export function clearCompletedTodos(listId: string): void {
  updateList(listId, (l) => ({ ...l, todos: l.todos.filter((t) => !t.completed) }))
}

export function restoreTrashedTodo(trashId: string): void {
  const entry = trashSnapshot.find((t) => t.id === trashId)
  if (!entry) return
  const { deletedAt: _d1, listId, ...todo } = entry
  void _d1
  trashSnapshot = trashSnapshot.filter((t) => t.id !== trashId)
  persistTable(db.trash, trashSnapshot)
  const target = listsSnapshot.find((l) => l.id === listId) ?? listsSnapshot[0]
  const restored = normalizeTodo(todo)
  if (target) {
    updateLists(
      listsSnapshot.map((l) =>
        l.id === target.id ? { ...l, todos: [restored, ...l.todos] } : l
      )
    )
    return
  }
  const list = makeList("My tasks")
  list.todos = [restored]
  updateLists([...listsSnapshot, list])
  appendOrder("list", list.id)
}

export function purgeTrashedTodo(trashId: string): void {
  trashSnapshot = trashSnapshot.filter((t) => t.id !== trashId)
  persistTable(db.trash, trashSnapshot)
  notify()
}

export function emptyTrash(): void {
  trashSnapshot = EMPTY_TRASH
  persistTable(db.trash, [])
  notify()
}

export function createNote(title: string): string {
  const note = makeNote(title)
  updateNotes([...notesSnapshot, note])
  appendOrder("note", note.id)
  return note.id
}

export function renameNote(id: string, title: string): void {
  updateNote(id, (n) => ({ ...n, title }))
}

export function setNoteColor(id: string, color: string | null): void {
  updateNote(id, (n) => ({ ...n, color }))
}

export function updateNoteContent(id: string, content: string): void {
  updateNote(id, (n) => (n.content === content ? n : { ...n, content }))
}

export function deleteNoteToTrash(id: string): string | null {
  const note = notesSnapshot.find((n) => n.id === id)
  if (!note) return null
  const entry: TrashedNote = { ...note, deletedAt: Date.now() }
  noteTrashSnapshot = [entry, ...noteTrashSnapshot]
  persistTable(db.noteTrash, noteTrashSnapshot)
  noteOrderSnapshot = noteOrderSnapshot.filter((noteId) => noteId !== id)
  persistMeta("note-order", JSON.stringify(noteOrderSnapshot))
  updateNotes(notesSnapshot.filter((n) => n.id !== id))
  return entry.id
}

export function restoreTrashedNote(trashId: string): void {
  const entry = noteTrashSnapshot.find((n) => n.id === trashId)
  if (!entry) return
  const { deletedAt: _d3, ...note } = entry
  void _d3
  noteTrashSnapshot = noteTrashSnapshot.filter((n) => n.id !== trashId)
  persistTable(db.noteTrash, noteTrashSnapshot)
  updateNotes([...notesSnapshot, normalizeNote(note)])
  appendOrder("note", note.id)
}

export function purgeTrashedNote(trashId: string): void {
  noteTrashSnapshot = noteTrashSnapshot.filter((n) => n.id !== trashId)
  persistTable(db.noteTrash, noteTrashSnapshot)
  notify()
}

export function emptyNoteTrash(): void {
  noteTrashSnapshot = EMPTY_NOTE_TRASH
  persistTable(db.noteTrash, [])
  notify()
}

export function setNoteOrder(ids: string[]): void {
  noteOrderSnapshot = orderIds(notesSnapshot, ids)
  notesSnapshot = sortByIds(notesSnapshot, noteOrderSnapshot)
  persistTable(db.notes, notesSnapshot)
  persistMeta("note-order", JSON.stringify(noteOrderSnapshot))
  notify()
}

export function restoreTodos(listId: string, todos: Todo[]): void {
  updateList(listId, (l) => ({ ...l, todos: [...todos, ...l.todos] }))
}