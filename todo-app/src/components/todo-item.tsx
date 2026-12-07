"use client"

import * as React from "react"
import { GripVertical, Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import type { Todo } from "@/lib/todo-store"

interface TodoItemProps {
  todo: Todo
  isDragging: boolean
  onToggle: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropOn: (id: string, placeAfter: boolean) => void
}

function TodoItem({
  todo,
  isDragging,
  onToggle,
  onRename,
  onDelete,
  onDragStart,
  onDragEnd,
  onDropOn,
}: TodoItemProps) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(todo.title)
  const editRef = React.useRef<HTMLDivElement>(null)
  const finishedRef = React.useRef(false)

  React.useEffect(() => {
    if (!editing) return
    const el = editRef.current?.querySelector("input")
    el?.focus()
    el?.select()
  }, [editing])

  const startEdit = () => {
    finishedRef.current = false
    setDraft(todo.title)
    setEditing(true)
  }

  const finishEdit = (save: boolean) => {
    if (finishedRef.current) return
    finishedRef.current = true
    setEditing(false)
    if (save) {
      const title = draft.trim()
      if (title && title !== todo.title) onRename(todo.id, title)
    }
  }

  return (
    <li
      draggable={!editing}
      data-todo-id={todo.id}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", todo.id)
        onDragStart(todo.id)
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = "move"
      }}
      onDrop={(e) => {
        e.preventDefault()
        const rect = e.currentTarget.getBoundingClientRect()
        onDropOn(todo.id, e.clientY > rect.top + rect.height / 2)
      }}
      className={`group flex cursor-grab items-center gap-2 px-2 py-2.5 transition-colors hover:bg-muted/50 active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <GripVertical className="size-3.5 shrink-0 text-muted-foreground/50" />
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
        aria-label={todo.title}
      />
      {editing ? (
        <div ref={editRef} className="min-w-0 flex-1">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishEdit(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") finishEdit(true)
              if (e.key === "Escape") finishEdit(false)
            }}
            placeholder="Task title..."
            aria-label="Task title"
          />
        </div>
      ) : (
        <>
          <span
            onDoubleClick={startEdit}
            title="Double-click to edit"
            className="flex-1 truncate text-sm text-foreground transition-colors data-[completed=true]:text-muted-foreground data-[completed=true]:line-through"
            data-completed={todo.completed}
          >
            {todo.title}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Edit title"
            className="shrink-0 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
            onClick={startEdit}
          >
            <Pencil className="size-3.5 text-muted-foreground" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${todo.title}`}
            className="shrink-0 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 hover:text-destructive dark:hover:text-red-400"
            onClick={() => onDelete(todo.id)}
          >
            <Trash2 className="size-3.5 text-muted-foreground" />
          </Button>
        </>
      )}
    </li>
  )
}

export { TodoItem }
