import Dexie, { type Table } from "dexie"
import type { TaskList, TrashedTaskList, TrashedTodo } from "./todo-store"

export class TodoAppDatabase extends Dexie {
  lists!: Table<TaskList, string>
  trash!: Table<TrashedTodo, string>
  trashLists!: Table<TrashedTaskList, string>

  constructor() {
    super("todo-app")
    this.version(1).stores({
      lists: "id, createdAt",
      trash: "id, listId, deletedAt",
      trashLists: "id, deletedAt",
    })
  }
}

export const db = new TodoAppDatabase()
