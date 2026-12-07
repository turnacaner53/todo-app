import { useEffect, useSyncExternalStore } from "react"
import type { Table } from "dexie"

import { db } from "./db"

export interface Todo {
  id: string
  title: string
  completed: boolean
  completedAt: number | null
  createdAt: number
}

export interface TaskList {
  id: string
  title: string
  createdAt: number
  todos: Todo[]
  color: string | null
}

export interface TrashedTodo extends Todo {
  listId: string
  deletedAt: number
}

export interface TrashedTaskList extends TaskList {
  deletedAt: number
}

export interface Note {
  id: string
  title: string
  content: string
  createdAt: number
  color: string | null
}

export interface TrashedNote extends Note {
  deletedAt: number
}

const STORAGE_KEY = "todo-app:lists"
const LEGACY_TODOS_KEY = "todo-app:todos"
const TRASH_KEY = "todo-app:trash"
const TRASH_LISTS_KEY = "todo-app:trash-lists"

const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

const EMPTY_LISTS: TaskList[] = []
const EMPTY_TRASH: TrashedTodo[] = []
const EMPTY_LIST_TRASH: TrashedTaskList[] = []
const EMPTY_NOTES: Note[] = []
const EMPTY_NOTE_TRASH: TrashedNote[] = []
const EMPTY_IDS: string[] = []

const listeners = new Set<() => void>()
let snapshot: TaskList[] = EMPTY_LISTS
let trashSnapshot: TrashedTodo[] = EMPTY_TRASH
let listTrashSnapshot: TrashedTaskList[] = EMPTY_LIST_TRASH
let notesSnapshot: Note[] = EMPTY_NOTES
let noteTrashSnapshot: TrashedNote[] = EMPTY_NOTE_TRASH
let orderSnapshot: string[] = EMPTY_IDS
let hydrated = false
let hydratePromise: Promise<void> | null = null
let writeQueue: Promise<unknown> = Promise.resolve()

export function trashDaysLeft(deletedAt: number) {
  return Math.max(0, 30 - Math.floor((Date.now() - deletedAt) / TRASH_RETENTION_MS))
}

function isTodo(value: unknown): value is Todo {
  if (typeof value !== "object" || value === null) return false
  const t = value as Record<string, unknown>
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.completed === "boolean" &&
    typeof t.createdAt === "number" &&
    (t.completedAt === undefined ||
      t.completedAt === null ||
      typeof t.completedAt === "number")
  )
}

function normalizeTodo(todo: Todo): Todo {
  const completedAt =
    typeof todo.completedAt === "number"
      ? todo.completedAt
      : todo.completed
        ? 0
        : null
  return completedAt === todo.completedAt
    ? todo
    : { ...todo, completedAt }
}

function isTaskList(value: unknown): value is TaskList {
  if (typeof value !== "object" || value === null) return false
  const l = value as Record<string, unknown>
  return (
    typeof l.id === "string" &&
    typeof l.title === "string" &&
    typeof l.createdAt === "number" &&
    Array.isArray(l.todos) &&
    (l.todos as unknown[]).every(isTodo)
  )
}

function isTrashedTodo(value: unknown): value is TrashedTodo {
  if (typeof value !== "object" || value === null) return false
  const t = value as Record<string, unknown>
  return (
    isTodo(value) &&
    typeof t.listId === "string" &&
    typeof t.deletedAt === "number"
  )
}

function isTrashedTaskList(value: unknown): value is TrashedTaskList {
  if (typeof value !== "object" || value === null) return false
  const l = value as Record<string, unknown>
  return isTaskList(value) && typeof l.deletedAt === "number"
}

function isNote(value: unknown): value is Note {
  if (typeof value !== "object" || value === null) return false
  const n = value as Record<string, unknown>
  return (
    typeof n.id === "string" &&
    typeof n.title === "string" &&
    typeof n.content === "string" &&
    typeof n.createdAt === "number" &&
    (n.color === undefined || n.color === null || typeof n.color === "string")
  )
}

function normalizeNote(note: Note): Note {
  const color =
    typeof note.color === "string" && note.color.length > 0 ? note.color : null
  return color === note.color ? note : { ...note, color }
}

function isTrashedNote(value: unknown): value is TrashedNote {
  if (typeof value !== "object" || value === null) return false
  const n = value as Record<string, unknown>
  return isNote(value) && typeof n.deletedAt === "number"
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function makeList(title: string, todos: Todo[] = []): TaskList {
  return { id: newId(), title, createdAt: Date.now(), todos, color: null }
}

function makeNote(title: string): Note {
  return {
    id: newId(),
    title,
    content: "",
    createdAt: Date.now(),
    color: null,
  }
}

function normalizeColor(list: TaskList): TaskList {
  const color =
    typeof list.color === "string" && list.color.length > 0 ? list.color : null
  return color === list.color ? list : { ...list, color }
}

function normalizeList(list: TaskList): TaskList {
  const withColor = normalizeColor(list)
  const todos = withColor.todos.map(normalizeTodo)
  return todos.every((t, i) => t === withColor.todos[i])
    ? withColor
    : { ...withColor, todos }
}

function parseArray(raw: string | null): unknown[] | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

async function migrateFromLocalStorage() {
  const rawLists = parseArray(window.localStorage.getItem(STORAGE_KEY))
  const rawLegacyTodos = parseArray(window.localStorage.getItem(LEGACY_TODOS_KEY))
  const rawTrash = parseArray(window.localStorage.getItem(TRASH_KEY))
  const rawListTrash = parseArray(window.localStorage.getItem(TRASH_LISTS_KEY))
  if (!rawLists && !rawLegacyTodos && !rawTrash && !rawListTrash) return
  const now = Date.now()
  const existingLists = await db.lists.toArray()
  if (existingLists.length === 0) {
    let migrated: TaskList[] = []
    if (rawLists) {
      migrated = rawLists.filter(isTaskList).map((l) => normalizeColor(l))
    }
    if (migrated.length === 0 && rawLegacyTodos) {
      const todos = rawLegacyTodos.filter(isTodo)
      if (todos.length > 0) migrated = [makeList("My tasks", todos)]
    }
    if (migrated.length > 0) await db.lists.bulkPut(migrated)
  }
  if (rawTrash) {
    const valid = rawTrash
      .filter(isTrashedTodo)
      .filter((t) => now - t.deletedAt < TRASH_RETENTION_MS)
    if (valid.length > 0) await db.trash.bulkPut(valid)
  }
  if (rawListTrash) {
    const valid = rawListTrash
      .filter(isTrashedTaskList)
      .filter((l) => now - l.deletedAt < TRASH_RETENTION_MS)
    if (valid.length > 0) await db.trashLists.bulkPut(valid)
  }
  window.localStorage.removeItem(STORAGE_KEY)
  window.localStorage.removeItem(LEGACY_TODOS_KEY)
  window.localStorage.removeItem(TRASH_KEY)
  window.localStorage.removeItem(TRASH_LISTS_KEY)
}

function savedOrder(key: string): Promise<Map<string, number>> {
  return db.meta.get(key).then((entry) => {
    const map = new Map<string, number>()
    if (!entry) return map
    try {
      const ids: unknown = JSON.parse(entry.value)
      if (Array.isArray(ids)) {
        ids.forEach((id, i) => {
          if (typeof id === "string") map.set(id, i)
        })
      }
    } catch {
      return map
    }
    return map
  })
}

function sortBySavedOrder<T extends { id: string; createdAt: number }>(
  items: T[],
  order: Map<string, number>
): T[] {
  if (order.size === 0) return items
  return [...items].sort((a, b) => {
    const ia = order.get(a.id)
    const ib = order.get(b.id)
    if (ia !== undefined && ib !== undefined) return ia - ib
    if (ia !== undefined) return -1
    if (ib !== undefined) return 1
    return a.createdAt - b.createdAt
  })
}

async function doHydrate() {
  try {
    await migrateFromLocalStorage()
    const now = Date.now()
    const [lists, trash, listTrash, notes, noteTrash, listOrder, noteOrder, itemOrder] =
      await Promise.all([
        db.lists.toArray(),
        db.trash.toArray(),
        db.trashLists.toArray(),
        db.notes.toArray(),
        db.trashNotes.toArray(),
        savedOrder("list-order"),
        savedOrder("note-order"),
        savedOrder("item-order"),
      ])
    let nextLists = sortBySavedOrder(
      lists.filter(isTaskList).map((l) => normalizeList(l)),
      listOrder
    )
    const nextTrash = trash
      .filter(isTrashedTodo)
      .filter((t) => now - t.deletedAt < TRASH_RETENTION_MS)
    const nextListTrash = listTrash
      .filter(isTrashedTaskList)
      .filter((l) => now - l.deletedAt < TRASH_RETENTION_MS)
    const nextNotes = sortBySavedOrder(
      notes.filter(isNote).map((n) => normalizeNote(n)),
      noteOrder
    )
    const nextNoteTrash = noteTrash
      .filter(isTrashedNote)
      .filter((n) => now - n.deletedAt < TRASH_RETENTION_MS)
    if (nextLists.length === 0) {
      nextLists = [makeList("My tasks")]
      await db.lists.bulkPut(nextLists)
    }
    let unified: string[]
    if (itemOrder.size > 0) {
      const known = new Set([
        ...nextLists.map((l) => l.id),
        ...nextNotes.map((n) => n.id),
      ])
      const valid = Array.from(itemOrder.keys()).filter((id) => known.has(id))
      const missing = [...nextLists.map((l) => l.id), ...nextNotes.map((n) => n.id)].filter(
        (id) => !valid.includes(id)
      )
      unified = [...valid, ...missing]
    } else {
      unified = [...nextLists.map((l) => l.id), ...nextNotes.map((n) => n.id)]
    }
    const listMap = new Map(nextLists.map((l) => [l.id, l] as const))
    const noteMap = new Map(nextNotes.map((n) => [n.id, n] as const))
    snapshot = unified
      .map((id) => listMap.get(id))
      .filter((l): l is TaskList => !!l)
    notesSnapshot = unified
      .map((id) => noteMap.get(id))
      .filter((n): n is Note => !!n)
    orderSnapshot = unified
    trashSnapshot = nextTrash
    listTrashSnapshot = nextListTrash
    noteTrashSnapshot = nextNoteTrash
  } catch {
    snapshot = [makeList("My tasks")]
    trashSnapshot = []
    listTrashSnapshot = []
    notesSnapshot = []
    noteTrashSnapshot = []
    orderSnapshot = [snapshot[0].id]
  } finally {
    hydrated = true
    listeners.forEach((listener) => listener())
  }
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

function enqueue(fn: () => Promise<unknown>) {
  writeQueue = writeQueue.then(() => fn()).catch(() => undefined)
}

function persistTable<T extends { id: string }>(
  table: Table<T, string>,
  next: T[]
) {
  enqueue(async () => {
    await db.transaction("rw", table, async () => {
      const ids = new Set(next.map((item) => item.id))
      const stale = (await table.toArray()).filter((item) => !ids.has(item.id))
      if (stale.length > 0) {
        await table.bulkDelete(stale.map((item) => item.id))
      }
      await table.bulkPut(next)
    })
  })
}

function persistOrder() {
  enqueue(async () => {
    await db.transaction("rw", db.lists, db.notes, db.meta, async () => {
      const listIds = new Set(snapshot.map((l) => l.id))
      const noteIds = new Set(notesSnapshot.map((n) => n.id))
      const staleLists = (await db.lists.toArray()).filter(
        (l) => !listIds.has(l.id)
      )
      if (staleLists.length > 0) {
        await db.lists.bulkDelete(staleLists.map((l) => l.id))
      }
      await db.lists.bulkPut(snapshot)
      const staleNotes = (await db.notes.toArray()).filter(
        (n) => !noteIds.has(n.id)
      )
      if (staleNotes.length > 0) {
        await db.notes.bulkDelete(staleNotes.map((n) => n.id))
      }
      await db.notes.bulkPut(notesSnapshot)
      await db.meta.put({
        key: "item-order",
        value: JSON.stringify(orderSnapshot),
      })
    })
  })
}

type OrderInsert = { id: string; afterId: string | null } | null

function rebuildOrder(
  nextLists: TaskList[],
  nextNotes: Note[],
  insert: OrderInsert
): string[] {
  const listIds = new Set(nextLists.map((l) => l.id))
  const noteIds = new Set(nextNotes.map((n) => n.id))
  let out = orderSnapshot.filter((id) => listIds.has(id) || noteIds.has(id))
  if (insert && (listIds.has(insert.id) || noteIds.has(insert.id))) {
    const at = insert.afterId ? out.indexOf(insert.afterId) : -1
    out = [...out.slice(0, at + 1), insert.id, ...out.slice(at + 1)]
  }
  const seen = new Set(out)
  const remaining = [...nextLists.map((l) => l.id), ...nextNotes.map((n) => n.id)].filter(
    (id) => !seen.has(id)
  )
  return [...out, ...remaining]
}

function persistTrash(next: TrashedTodo[]) {
  persistTable(db.trash, next)
}

function persistListTrash(next: TrashedTaskList[]) {
  persistTable(db.trashLists, next)
}

function persistNoteTrash(next: TrashedNote[]) {
  persistTable(db.trashNotes, next)
}

function getSnapshot(): TaskList[] {
  return snapshot
}

function getServerSnapshot(): TaskList[] {
  return EMPTY_LISTS
}

function getTrashSnapshot(): TrashedTodo[] {
  return trashSnapshot
}

function getServerTrashSnapshot(): TrashedTodo[] {
  return EMPTY_TRASH
}

function getListTrashSnapshot(): TrashedTaskList[] {
  return listTrashSnapshot
}

function getServerListTrashSnapshot(): TrashedTaskList[] {
  return EMPTY_LIST_TRASH
}

function getNotesSnapshot(): Note[] {
  return notesSnapshot
}

function getServerNotesSnapshot(): Note[] {
  return EMPTY_NOTES
}

function getNoteTrashSnapshot(): TrashedNote[] {
  return noteTrashSnapshot
}

function getServerNoteTrashSnapshot(): TrashedNote[] {
  return EMPTY_NOTE_TRASH
}

function useHydrated<T>(get: () => T, getServer: () => T) {
  const value = useSyncExternalStore(subscribe, get, getServer)
  useEffect(() => {
    void hydrate()
  }, [])
  return value
}

function getHydratedSnapshot() {
  return hydrated
}

function useStoreHydrated() {
  const value = useSyncExternalStore(subscribe, getHydratedSnapshot, () => false)
  useEffect(() => {
    void hydrate()
  }, [])
  return value
}

function useTaskLists() {
  return useHydrated(getSnapshot, getServerSnapshot)
}

function useTrash() {
  return useHydrated(getTrashSnapshot, getServerTrashSnapshot)
}

function useListTrash() {
  return useHydrated(getListTrashSnapshot, getServerListTrashSnapshot)
}

function useNotes() {
  return useHydrated(getNotesSnapshot, getServerNotesSnapshot)
}

function getItemOrderSnapshot() {
  return orderSnapshot
}

function getServerItemOrderSnapshot() {
  return EMPTY_IDS
}

function useItemOrder() {
  return useHydrated(getItemOrderSnapshot, getServerItemOrderSnapshot)
}

function useNoteTrash() {
  return useHydrated(getNoteTrashSnapshot, getServerNoteTrashSnapshot)
}

function updateStore(next: TaskList[], insert: OrderInsert = null) {
  snapshot = next
  orderSnapshot = rebuildOrder(next, notesSnapshot, insert)
  persistOrder()
  listeners.forEach((listener) => listener())
}

function updateList(listId: string, fn: (list: TaskList) => TaskList) {
  updateStore(snapshot.map((l) => (l.id === listId ? fn(l) : l)))
}

function addList(title: string): string {
  const list = makeList(title)
  updateStore([...snapshot, list])
  return list.id
}

function copyList(listId: string): string | null {
  const list = snapshot.find((l) => l.id === listId)
  if (!list) return null
  const copy: TaskList = {
    id: newId(),
    title: `${list.title} - copy`,
    createdAt: Date.now(),
    todos: list.todos.map((t) => ({ ...t, id: newId() })),
    color: list.color,
  }
  const idx = snapshot.findIndex((l) => l.id === listId)
  const next = [...snapshot]
  next.splice(idx + 1, 0, copy)
  updateStore(next, { id: copy.id, afterId: listId })
  return copy.id
}

function deleteList(id: string) {
  updateStore(snapshot.filter((l) => l.id !== id))
}

function moveItemToIndex(draggedId: string, toIndex: number) {
  const from = orderSnapshot.findIndex((id) => id === draggedId)
  if (from === -1) return
  const order = [...orderSnapshot]
  const [item] = order.splice(from, 1)
  const to = Math.max(0, Math.min(toIndex, order.length))
  if (to === from) return
  order.splice(to, 0, item)
  const listMap = new Map(snapshot.map((l) => [l.id, l] as const))
  const noteMap = new Map(notesSnapshot.map((n) => [n.id, n] as const))
  orderSnapshot = order
  snapshot = order
    .map((id) => listMap.get(id))
    .filter((l): l is TaskList => !!l)
  notesSnapshot = order
    .map((id) => noteMap.get(id))
    .filter((n): n is Note => !!n)
  persistOrder()
  listeners.forEach((listener) => listener())
}

function moveTodoToEnd(listId: string, todoId: string) {
  updateList(listId, (l) => {
    const from = l.todos.findIndex((t) => t.id === todoId)
    if (from === -1 || from === l.todos.length - 1) return l
    const todos = [...l.todos]
    const [item] = todos.splice(from, 1)
    todos.push(item)
    return { ...l, todos }
  })
}

function moveListToTrash(listId: string) {
  const list = snapshot.find((l) => l.id === listId)
  if (!list) return
  const entry: TrashedTaskList = { ...list, deletedAt: Date.now() }
  listTrashSnapshot = [entry, ...listTrashSnapshot]
  persistListTrash(listTrashSnapshot)
  updateStore(snapshot.filter((l) => l.id !== listId))
}

function restoreTrashList(trashId: string) {
  const entry = listTrashSnapshot.find((l) => l.id === trashId)
  if (!entry) return
  const list: TaskList = {
    id: entry.id,
    title: entry.title,
    createdAt: entry.createdAt,
    todos: entry.todos,
    color: entry.color,
  }
  listTrashSnapshot = listTrashSnapshot.filter((l) => l.id !== trashId)
  persistListTrash(listTrashSnapshot)
  updateStore([...snapshot, list])
}

function purgeTrashList(trashId: string) {
  listTrashSnapshot = listTrashSnapshot.filter((l) => l.id !== trashId)
  persistListTrash(listTrashSnapshot)
  listeners.forEach((listener) => listener())
}

function emptyListTrash() {
  listTrashSnapshot = []
  persistListTrash(listTrashSnapshot)
  listeners.forEach((listener) => listener())
}

function addTodo(listId: string, title: string) {
  const todo: Todo = {
    id: newId(),
    title,
    completed: false,
    completedAt: null,
    createdAt: Date.now(),
  }
  updateList(listId, (l) => ({ ...l, todos: [todo, ...l.todos] }))
}

function toggleTodo(listId: string, todoId: string) {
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

function setListColor(listId: string, color: string | null) {
  updateList(listId, (l) => ({ ...l, color }))
}

function renameList(listId: string, title: string) {
  updateList(listId, (l) => ({ ...l, title }))
}

function renameTodo(listId: string, todoId: string, title: string) {
  updateList(
    listId,
    (l) => ({
      ...l,
      todos: l.todos.map((t) => (t.id === todoId ? { ...t, title } : t)),
    })
  )
}

function deleteTodo(listId: string, todoId: string) {
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => t.id !== todoId) })
  )
}

function moveTodo(listId: string, draggedId: string, targetId: string, placeAfter: boolean) {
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

function moveToTrash(listId: string, todoId: string) {
  const list = snapshot.find((l) => l.id === listId)
  const todo = list?.todos.find((t) => t.id === todoId)
  if (!todo) return
  const entry: TrashedTodo = { ...todo, listId, deletedAt: Date.now() }
  trashSnapshot = [entry, ...trashSnapshot]
  persistTrash(trashSnapshot)
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => t.id !== todoId) })
  )
}

function restoreTrashTodo(trashId: string) {
  const entry = trashSnapshot.find((t) => t.id === trashId)
  if (!entry) return
  const target =
    snapshot.find((l) => l.id === entry.listId) ?? snapshot[0]
  const todo: Todo = {
    id: entry.id,
    title: entry.title,
    completed: entry.completed,
    completedAt: typeof entry.completedAt === "number" ? entry.completedAt : null,
    createdAt: entry.createdAt,
  }
  trashSnapshot = trashSnapshot.filter((t) => t.id !== trashId)
  persistTrash(trashSnapshot)
  if (target) {
    updateStore(
      snapshot.map((l) =>
        l.id === target.id ? { ...l, todos: [todo, ...l.todos] } : l
      )
    )
    return
  }
  const list = makeList("My tasks", [todo])
  updateStore([...snapshot, list])
}

function purgeTrashTodo(trashId: string) {
  trashSnapshot = trashSnapshot.filter((t) => t.id !== trashId)
  persistTrash(trashSnapshot)
  listeners.forEach((listener) => listener())
}

function emptyTrash() {
  trashSnapshot = []
  persistTrash(trashSnapshot)
  listeners.forEach((listener) => listener())
}

function clearCompletedTodos(listId: string) {
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => !t.completed) })
  )
}

function updateNotesStore(next: Note[], insert: OrderInsert = null) {
  notesSnapshot = next
  orderSnapshot = rebuildOrder(snapshot, next, insert)
  persistOrder()
  listeners.forEach((listener) => listener())
}

function updateNote(noteId: string, fn: (note: Note) => Note) {
  updateNotesStore(notesSnapshot.map((n) => (n.id === noteId ? fn(n) : n)))
}

function addNote(title: string): string {
  const note = makeNote(title)
  updateNotesStore([...notesSnapshot, note])
  return note.id
}

function copyNote(noteId: string): string | null {
  const note = notesSnapshot.find((n) => n.id === noteId)
  if (!note) return null
  const copy: Note = {
    id: newId(),
    title: `${note.title} - copy`,
    content: note.content,
    createdAt: Date.now(),
    color: note.color,
  }
  const idx = notesSnapshot.findIndex((n) => n.id === noteId)
  const next = [...notesSnapshot]
  next.splice(idx + 1, 0, copy)
  updateNotesStore(next, { id: copy.id, afterId: noteId })
  return copy.id
}

function renameNote(noteId: string, title: string) {
  updateNote(noteId, (n) => ({ ...n, title }))
}

function setNoteColor(noteId: string, color: string | null) {
  updateNote(noteId, (n) => ({ ...n, color }))
}

function updateNoteContent(noteId: string, content: string) {
  updateNote(noteId, (n) => (n.content === content ? n : { ...n, content }))
}

function moveNoteToTrash(noteId: string) {
  const note = notesSnapshot.find((n) => n.id === noteId)
  if (!note) return
  const entry: TrashedNote = { ...note, deletedAt: Date.now() }
  noteTrashSnapshot = [entry, ...noteTrashSnapshot]
  persistNoteTrash(noteTrashSnapshot)
  updateNotesStore(notesSnapshot.filter((n) => n.id !== noteId))
}

function restoreTrashNote(trashId: string) {
  const entry = noteTrashSnapshot.find((n) => n.id === trashId)
  if (!entry) return
  const note: Note = {
    id: entry.id,
    title: entry.title,
    content: entry.content,
    createdAt: entry.createdAt,
    color: typeof entry.color === "string" ? entry.color : null,
  }
  noteTrashSnapshot = noteTrashSnapshot.filter((n) => n.id !== trashId)
  persistNoteTrash(noteTrashSnapshot)
  updateNotesStore([...notesSnapshot, note])
}

function purgeTrashNote(trashId: string) {
  noteTrashSnapshot = noteTrashSnapshot.filter((n) => n.id !== trashId)
  persistNoteTrash(noteTrashSnapshot)
  listeners.forEach((listener) => listener())
}

function emptyNoteTrash() {
  noteTrashSnapshot = []
  persistNoteTrash(noteTrashSnapshot)
  listeners.forEach((listener) => listener())
}

export {
  useTaskLists,
  useTrash,
  useListTrash,
  useNotes,
  useNoteTrash,
  useItemOrder,
  useStoreHydrated,
  addList,
  copyList,
  deleteList,
  addTodo,
  toggleTodo,
  setListColor,
  renameList,
  renameTodo,
  deleteTodo,
  moveTodo,
  moveTodoToEnd,
  moveItemToIndex,
  moveListToTrash,
  restoreTrashTodo,
  restoreTrashList,
  purgeTrashTodo,
  purgeTrashList,
  emptyTrash,
  emptyListTrash,
  clearCompletedTodos,
  addNote,
  copyNote,
  renameNote,
  setNoteColor,
  updateNoteContent,
  moveNoteToTrash,
  restoreTrashNote,
  purgeTrashNote,
  emptyNoteTrash,
}
