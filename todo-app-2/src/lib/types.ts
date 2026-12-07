export type Priority = "none" | "low" | "medium" | "high"

export interface Todo {
  id: string
  title: string
  completed: boolean
  completedAt: number | null
  createdAt: number
  dueDate: number | null
  priority: Priority
}

export interface TaskList {
  id: string
  title: string
  color: string | null
  createdAt: number
  todos: Todo[]
}

export interface Note {
  id: string
  title: string
  content: string
  color: string | null
  createdAt: number
}

export interface TrashedTodo extends Todo {
  listId: string
  deletedAt: number
}

export interface TrashedTaskList extends TaskList {
  deletedAt: number
}

export interface TrashedNote extends Note {
  deletedAt: number
}

export interface SearchHit {
  kind: "list" | "note" | "task"
  id: string
  listId?: string
  title: string
  subtitle?: string
}