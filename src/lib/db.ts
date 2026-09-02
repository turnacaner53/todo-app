import Dexie, { type Table } from "dexie"
import type {
  Note,
  TaskList,
  TrashedNote,
  TrashedTaskList,
  TrashedTodo,
} from "./todo-store"

export class TodoAppDatabase extends Dexie {
  lists!: Table<TaskList, string>
  trash!: Table<TrashedTodo, string>
  trashLists!: Table<TrashedTaskList, string>
  notes!: Table<Note, string>
  trashNotes!: Table<TrashedNote, string>

  constructor() {
    super("todo-app")
    this.version(1).stores({
      lists: "id, createdAt",
      trash: "id, listId, deletedAt",
      trashLists: "id, deletedAt",
    })
    this.version(2).stores({
      notes: "id, createdAt",
      trashNotes: "id, deletedAt",
    })
  }
}

export const db = new TodoAppDatabase()
