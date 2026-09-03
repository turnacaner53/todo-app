"use client"

import { GripVertical, ListTodo } from "lucide-react"

import { CardActionsBar } from "@/components/card-actions-bar"
import { Badge } from "@/components/ui/badge"
import { listColorDotStyle, listTintStyle } from "@/lib/list-colors"
import { copyList, setListColor } from "@/lib/todo-store"
import type { TaskList } from "@/lib/todo-store"
import { formatDateTime } from "@/lib/utils"

interface TaskListCardProps {
  list: TaskList
  isDragging: boolean
  onOpen: (id: string) => void
  onTrash: (id: string) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropOn: (id: string, placeAfter: boolean) => void
}

const PREVIEW_COUNT = 3

function TaskListCard({
  list,
  isDragging,
  onOpen,
  onTrash,
  onDragStart,
  onDragEnd,
  onDropOn,
}: TaskListCardProps) {
  const doneCount = list.todos.filter((t) => t.completed).length
  const activeCount = list.todos.length - doneCount
  const progress =
    list.todos.length === 0
      ? 0
      : Math.round((doneCount / list.todos.length) * 100)
  const preview = list.todos.slice(0, PREVIEW_COUNT)
  const remaining = list.todos.length - preview.length

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", list.id)
        onDragStart(list.id)
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = "move"
      }}
      onDrop={(e) => {
        e.preventDefault()
        const rect = e.currentTarget.getBoundingClientRect()
        onDropOn(list.id, e.clientY > rect.top + rect.height / 2)
      }}
      className={`mb-4 break-inside-avoid transition-opacity ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div
        className="rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition hover:border-primary/30 hover:shadow-md"
        style={listTintStyle(list.color, 18)}
      >
        <button
          type="button"
          onClick={() => onOpen(list.id)}
          className="w-full cursor-grab p-5 text-left active:cursor-grabbing"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <GripVertical className="size-3.5 shrink-0 text-muted-foreground/50" />
              <ListTodo className="size-3.5 shrink-0 text-primary" />
              <span
                className="size-2 shrink-0 rounded-full"
                style={listColorDotStyle(list.color)}
              />
              <h3 className="truncate text-sm font-semibold">{list.title}</h3>
            </div>
            <Badge variant={progress === 100 ? "default" : "secondary"}>
              %{progress}
            </Badge>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {list.todos.length > 0
              ? `${activeCount} open · ${doneCount} done`
              : "No tasks yet"}
            {" · "}
            Created {formatDateTime(list.createdAt)}
          </p>
          {preview.length > 0 ? (
            <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
              {preview.map((todo) => (
                <li key={todo.id} className="flex items-center gap-2 text-xs">
                  <span
                    className={`size-1.5 shrink-0 rounded-full ${
                      todo.completed ? "bg-muted-foreground" : "bg-primary"
                    }`}
                  />
                  <span
                    className={
                      todo.completed
                        ? "truncate text-muted-foreground line-through"
                        : "truncate text-foreground"
                    }
                  >
                    {todo.title}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {remaining > 0 && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              +{remaining} more
            </p>
          )}
        </button>
        <CardActionsBar
          color={list.color}
          title={list.title}
          onSetColor={(c) => setListColor(list.id, c)}
          onCopy={() => copyList(list.id)}
          onTrash={() => onTrash(list.id)}
        />
      </div>
    </div>
  )
}

export { TaskListCard }
