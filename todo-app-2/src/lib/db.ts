import Dexie, { type Table } from "dexie"

import type {
  Note,
  TaskList,
  TrashedNote,
  TrashedTaskList,
  TrashedTodo,
} from "./types"

export interface MetaEntry {
  key: string
  value: string
}

export class TodoApp2Database extends Dexie {
  lists!: Table<TaskList, string>
  notes!: Table<Note, string>
  trash!: Table<TrashedTodo, string>
  listTrash!: Table<TrashedTaskList, string>
  noteTrash!: Table<TrashedNote, string>
  meta!: Table<MetaEntry, string>

  constructor() {
    super("todo-app-2")
    this.version(1).stores({
      lists: "id, createdAt",
      notes: "id, createdAt",
      trash: "id, listId, deletedAt",
      listTrash: "id, deletedAt",
      noteTrash: "id, deletedAt",
      meta: "key",
    })
  }
}

export const db = new TodoApp2Database()