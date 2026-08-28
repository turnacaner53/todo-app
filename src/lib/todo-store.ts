import { useSyncExternalStore } from "react"

export interface Todo {
  id: string
  title: string
  completed: boolean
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

const STORAGE_KEY = "todo-app:lists"
const LEGACY_TODOS_KEY = "todo-app:todos"
const TRASH_KEY = "todo-app:trash"
const TRASH_LISTS_KEY = "todo-app:trash-lists"

const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

const EMPTY_LISTS: TaskList[] = []
const EMPTY_TRASH: TrashedTodo[] = []
const EMPTY_LIST_TRASH: TrashedTaskList[] = []

const listeners = new Set<() => void>()
let snapshot: TaskList[] = EMPTY_LISTS
let trashSnapshot: TrashedTodo[] = EMPTY_TRASH
let listTrashSnapshot: TrashedTaskList[] = EMPTY_LIST_TRASH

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
    typeof t.createdAt === "number"
  )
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

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function makeList(title: string, todos: Todo[] = []): TaskList {
  return { id: newId(), title, createdAt: Date.now(), todos, color: null }
}

function persist(next: TaskList[]): TaskList[] {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // localStorage may be unavailable; keep in-memory state
  }
  return next
}

function persistTrash(next: TrashedTodo[]): TrashedTodo[] {
  try {
    window.localStorage.setItem(TRASH_KEY, JSON.stringify(next))
  } catch {
    // localStorage may be unavailable; keep in-memory state
  }
  return next
}

function persistListTrash(next: TrashedTaskList[]): TrashedTaskList[] {
  try {
    window.localStorage.setItem(TRASH_LISTS_KEY, JSON.stringify(next))
  } catch {
    // localStorage may be unavailable; keep in-memory state
  }
  return next
}

function normalizeColor(list: TaskList): TaskList {
  const color =
    typeof list.color === "string" && list.color.length > 0 ? list.color : null
  return color === list.color ? list : { ...list, color }
}

function loadFromStorage(): TaskList[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const valid = parsed
          .filter(isTaskList)
          .map((l) => normalizeColor(l))
        if (valid.length > 0) return persist(valid)
      }
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_TODOS_KEY)
    if (legacyRaw) {
      const parsedLegacy: unknown = JSON.parse(legacyRaw)
      if (Array.isArray(parsedLegacy)) {
        const valid = parsedLegacy.filter(isTodo)
        if (valid.length > 0) {
          const migrated = persist([makeList("My tasks", valid)])
          window.localStorage.removeItem(LEGACY_TODOS_KEY)
          return migrated
        }
      }
    }
  } catch {
    // fall through to a seeded list
  }
  return persist([makeList("My tasks")])
}

function loadTrashFromStorage(): TrashedTodo[] {
  try {
    const raw = window.localStorage.getItem(TRASH_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const now = Date.now()
        const valid = parsed
          .filter(isTrashedTodo)
          .filter((t) => now - t.deletedAt < TRASH_RETENTION_MS)
        return persistTrash(valid)
      }
    }
  } catch {
    // fall through to an empty trash
  }
  return persistTrash([])
}

function loadListTrashFromStorage(): TrashedTaskList[] {
  try {
    const raw = window.localStorage.getItem(TRASH_LISTS_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const now = Date.now()
        const valid = parsed
          .filter(isTrashedTaskList)
          .filter((l) => now - l.deletedAt < TRASH_RETENTION_MS)
        return persistListTrash(valid)
      }
    }
  } catch {
    // fall through to an empty trash
  }
  return persistListTrash([])
}

function ensureLoaded() {
  if (typeof window !== "undefined" && snapshot === EMPTY_LISTS) {
    snapshot = loadFromStorage()
    trashSnapshot = loadTrashFromStorage()
    listTrashSnapshot = loadListTrashFromStorage()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): TaskList[] {
  ensureLoaded()
  return snapshot
}

function getServerSnapshot(): TaskList[] {
  return EMPTY_LISTS
}

function getTrashSnapshot(): TrashedTodo[] {
  ensureLoaded()
  return trashSnapshot
}

function getServerTrashSnapshot(): TrashedTodo[] {
  return EMPTY_TRASH
}

function getListTrashSnapshot(): TrashedTaskList[] {
  ensureLoaded()
  return listTrashSnapshot
}

function getServerListTrashSnapshot(): TrashedTaskList[] {
  return EMPTY_LIST_TRASH
}

function updateStore(next: TaskList[]) {
  snapshot = persist(next)
  listeners.forEach((listener) => listener())
}

function updateList(listId: string, fn: (list: TaskList) => TaskList) {
  updateStore(snapshot.map((l) => (l.id === listId ? fn(l) : l)))
}

function useTaskLists() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

function useTrash() {
  return useSyncExternalStore(
    subscribe,
    getTrashSnapshot,
    getServerTrashSnapshot
  )
}

function useListTrash() {
  return useSyncExternalStore(
    subscribe,
    getListTrashSnapshot,
    getServerListTrashSnapshot
  )
}

function addList(title: string): string {
  const list = makeList(title)
  updateStore([...snapshot, list])
  return list.id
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
  listTrashSnapshot = persistListTrash([entry, ...listTrashSnapshot])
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
  listTrashSnapshot = persistListTrash(
    listTrashSnapshot.filter((l) => l.id !== trashId)
  )
  updateStore([...snapshot, list])
}

function purgeTrashList(trashId: string) {
  listTrashSnapshot = persistListTrash(
    listTrashSnapshot.filter((l) => l.id !== trashId)
  )
  listeners.forEach((listener) => listener())
}

function emptyListTrash() {
  listTrashSnapshot = persistListTrash([])
  listeners.forEach((listener) => listener())
}

function addTodo(listId: string, title: string) {
  const todo: Todo = {
    id: newId(),
    title,
    completed: false,
    createdAt: Date.now(),
  }
  updateList(listId, (l) => ({ ...l, todos: [todo, ...l.todos] }))
}

function toggleTodo(listId: string, todoId: string) {
  updateList(listId, (l) => ({
    ...l,
    todos: l.todos.map((t) =>
      t.id === todoId ? { ...t, completed: !t.completed } : t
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
  trashSnapshot = persistTrash([entry, ...trashSnapshot])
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
    createdAt: entry.createdAt,
  }
  trashSnapshot = persistTrash(trashSnapshot.filter((t) => t.id !== trashId))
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
  trashSnapshot = persistTrash(trashSnapshot.filter((t) => t.id !== trashId))
  listeners.forEach((listener) => listener())
}

function emptyTrash() {
  trashSnapshot = persistTrash([])
  listeners.forEach((listener) => listener())
}

function clearCompletedTodos(listId: string) {
  const list = snapshot.find((l) => l.id === listId)
  if (!list) return
  const now = Date.now()
  const entries: TrashedTodo[] = list.todos
    .filter((t) => t.completed)
    .map((t) => ({ ...t, listId, deletedAt: now }))
  if (entries.length === 0) return
  trashSnapshot = persistTrash([...entries, ...trashSnapshot])
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => !t.completed) })
  )
}

export {
  useTaskLists,
  useTrash,
  useListTrash,
  addList,
  deleteList,
  addTodo,
  toggleTodo,
  setListColor,
  renameList,
  renameTodo,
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
}
