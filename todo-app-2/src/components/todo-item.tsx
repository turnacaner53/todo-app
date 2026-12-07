"use client"

import { useState } from "react"
import { CalendarIcon, Flag, Trash2 } from "lucide-react"

import { Checkbox } from "@ui-sdk/react/checkbox"
import { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger } from "@ui-sdk/react/date-picker"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"

import { msToIso, isoToMs } from "@/lib/dates"
import {
  deleteTodoToTrash,
  renameTodo,
  restoreTrashedTodo,
  setTodoDue,
  setTodoPriority,
  toggleTodo,
} from "@/lib/store"
import { offerUndo } from "@/lib/undo"
import type { Priority, Todo } from "@/lib/types"

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "none", label: "No priority" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
]

const PRIORITY_COLOR: Record<Priority, string> = {
  none: "text-muted-foreground",
  low: "text-muted-foreground",
  medium: "text-accent",
  high: "text-danger",
}

export function TodoItem({
  listId,
  todo,
  overdue,
}: {
  listId: string
  todo: Todo
  overdue: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(todo.title)

  const commit = () => {
    setEditing(false)
    const value = draft.trim()
    if (value && value !== todo.title) renameTodo(listId, todo.id, value)
    else setDraft(todo.title)
  }

  return (
    <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => toggleTodo(listId, todo.id)}
        aria-label={`Mark "${todo.title}" ${todo.completed ? "not done" : "done"}`}
      />
      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit()
            if (e.key === "Escape") {
              setDraft(todo.title)
              setEditing(false)
            }
          }}
          aria-label="Task title"
          className="min-w-0 flex-1 rounded-md bg-transparent text-sm outline-none ring-1 ring-accent px-1"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft(todo.title)
            setEditing(true)
          }}
          className={
            "min-w-0 flex-1 truncate text-left text-sm " +
            (todo.completed ? "text-muted-foreground line-through" : "")
          }
        >
          {todo.title}
        </button>
      )}
      <DatePicker
        value={todo.dueDate !== null ? msToIso(todo.dueDate) : undefined}
        onValueChange={(value) =>
          setTodoDue(
            listId,
            todo.id,
            typeof value === "string" && value ? isoToMs(value) : null
          )
        }
      >
        <div className="flex items-center gap-1">
          <DatePickerInput
            aria-label={`Due date for "${todo.title}"`}
            placeholder="Due"
            className={
              "w-16 rounded-md bg-transparent px-1 text-xs outline-none hover:bg-muted " +
              (overdue ? "text-danger" : "text-muted-foreground")
            }
          />
          <DatePickerTrigger
            aria-label="Pick due date"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <CalendarIcon className="size-3.5" />
          </DatePickerTrigger>
        </div>
        <DatePickerContent className="border-border bg-popover text-popover-foreground" />
      </DatePicker>
      <Menu
        items={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))}
        onAction={(value) => setTodoPriority(listId, todo.id, value as Priority)}
      >
        <MenuTrigger
          aria-label={`Priority: ${todo.priority}`}
          className={"rounded-md p-1 hover:bg-muted " + PRIORITY_COLOR[todo.priority]}
        >
          <Flag className="size-3.5" />
        </MenuTrigger>
        <MenuContent className="border-border bg-popover text-popover-foreground">
          {PRIORITIES.map((p) => (
            <MenuItem key={p.value} value={p.value}>
              {p.label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <button
        type="button"
        aria-label={`Delete "${todo.title}"`}
        onClick={() => {
          const trashId = deleteTodoToTrash(listId, todo.id)
          if (trashId)
            offerUndo("Task moved to trash", () => restoreTrashedTodo(trashId))
        }}
        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-danger"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}