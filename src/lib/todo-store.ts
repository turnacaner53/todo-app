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

const listeners = new Set<() => void>()
let snapshot: TaskList[] = EMPTY_LISTS
let trashSnapshot: TrashedTodo[] = EMPTY_TRASH
let listTrashSnapshot: TrashedTaskList[] = EMPTY_LIST_TRASH
let notesSnapshot: Note[] = EMPTY_NOTES
let noteTrashSnapshot: TrashedNote[] = EMPTY_NOTE_TRASH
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

async function doHydrate() {
  try {
    await migrateFromLocalStorage()
    const now = Date.now()
    const [lists, trash, listTrash, notes, noteTrash] = await Promise.all([
      db.lists.toArray(),
      db.trash.toArray(),
      db.trashLists.toArray(),
      db.notes.toArray(),
      db.trashNotes.toArray(),
    ])
    let nextLists = lists.filter(isTaskList).map((l) => normalizeList(l))
    const nextTrash = trash
      .filter(isTrashedTodo)
      .filter((t) => now - t.deletedAt < TRASH_RETENTION_MS)
    const nextListTrash = listTrash
      .filter(isTrashedTaskList)
      .filter((l) => now - l.deletedAt < TRASH_RETENTION_MS)
    const nextNotes = notes.filter(isNote).map((n) => normalizeNote(n))
    const nextNoteTrash = noteTrash
      .filter(isTrashedNote)
      .filter((n) => now - n.deletedAt < TRASH_RETENTION_MS)
    if (nextLists.length === 0) {
      nextLists = [makeList("My tasks")]
      await db.lists.bulkPut(nextLists)
    }
    snapshot = nextLists
    trashSnapshot = nextTrash
    listTrashSnapshot = nextListTrash
    notesSnapshot = nextNotes
    noteTrashSnapshot = nextNoteTrash
  } catch {
    snapshot = [makeList("My tasks")]
    trashSnapshot = []
    listTrashSnapshot = []
    notesSnapshot = []
    noteTrashSnapshot = []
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

function persistLists(next: TaskList[]) {
  persistTable(db.lists, next)
}

function persistTrash(next: TrashedTodo[]) {
  persistTable(db.trash, next)
}

function persistListTrash(next: TrashedTaskList[]) {
  persistTable(db.trashLists, next)
}

function persistNotes(next: Note[]) {
  persistTable(db.notes, next)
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

function useNoteTrash() {
  return useHydrated(getNoteTrashSnapshot, getServerNoteTrashSnapshot)
}

function updateStore(next: TaskList[]) {
  snapshot = next
  persistLists(next)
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
  updateStore(next)
  return copy.id
}

function deleteList(id: string) {
  updateStore(snapshot.filter((l) => l.id !== id))
}

function moveList(draggedId: string, targetId: string, placeAfter: boolean) {
  if (draggedId === targetId) return
  const from = snapshot.findIndex((l) => l.id === draggedId)
  if (from === -1) return
  const lists = [...snapshot]
  const [item] = lists.splice(from, 1)
  let to = lists.findIndex((l) => l.id === targetId)
  if (to === -1) return
  if (placeAfter) to += 1
  lists.splice(to, 0, item)
  updateStore(lists)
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

function updateNotesStore(next: Note[]) {
  notesSnapshot = next
  persistNotes(next)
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
  updateNotesStore(next)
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
  moveList,
  moveToTrash,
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
