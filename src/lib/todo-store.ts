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

const STORAGE_KEY = "todo-app:lists"
const LEGACY_TODOS_KEY = "todo-app:todos"

const EMPTY_LISTS: TaskList[] = []

const listeners = new Set<() => void>()
let snapshot: TaskList[] = EMPTY_LISTS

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

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): TaskList[] {
  if (typeof window !== "undefined" && snapshot === EMPTY_LISTS) {
    snapshot = loadFromStorage()
  }
  return snapshot
}

function getServerSnapshot(): TaskList[] {
  return EMPTY_LISTS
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

function addList(title: string): string {
  const list = makeList(title)
  updateStore([...snapshot, list])
  return list.id
}

function deleteList(id: string) {
  updateStore(snapshot.filter((l) => l.id !== id))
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

function deleteTodo(listId: string, todoId: string) {
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => t.id !== todoId) })
  )
}

function clearCompletedTodos(listId: string) {
  updateList(
    listId,
    (l) => ({ ...l, todos: l.todos.filter((t) => !t.completed) })
  )
}

export {
  useTaskLists,
  addList,
  deleteList,
  addTodo,
  toggleTodo,
  setListColor,
  renameList,
  renameTodo,
  deleteTodo,
  clearCompletedTodos,
}
