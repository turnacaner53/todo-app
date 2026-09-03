"use client"

import * as React from "react"
import {
  ArrowLeft,
  ListTodo,
  PaintBucket,
  Pencil,
  Plus,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TodoItem } from "@/components/todo-item"
import {
  addTodo,
  clearCompletedTodos,
  deleteTodo,
  moveTodo,
  moveTodoToEnd,
  renameList,
  renameTodo,
  setListColor,
  toggleTodo,
} from "@/lib/todo-store"
import type { TaskList } from "@/lib/todo-store"
import { LIST_COLOR_PALETTE, listTintStyle } from "@/lib/list-colors"
import { formatDateTime } from "@/lib/utils"

type Filter = "all" | "active" | "done"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "done", label: "Done" },
]

function TaskListView({ list, onBack }: { list: TaskList; onBack: () => void }) {
  const [input, setInput] = React.useState("")
  const [filter, setFilter] = React.useState<Filter>("all")
  const [editingTitle, setEditingTitle] = React.useState(false)
  const [titleDraft, setTitleDraft] = React.useState(list.title)
  const [colorPopupOpen, setColorPopupOpen] = React.useState(false)
  const [draggingId, setDraggingId] = React.useState<string | null>(null)
  const titleRef = React.useRef<HTMLDivElement>(null)
  const titleFinishedRef = React.useRef(false)
  const colorPopupRef = React.useRef<HTMLDivElement>(null)
  const todos = list.todos

  React.useEffect(() => {
    if (!colorPopupOpen) return
    const onMouseDown = (e: MouseEvent) => {
      if (
        colorPopupRef.current &&
        !colorPopupRef.current.contains(e.target as Node)
      ) {
        setColorPopupOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setColorPopupOpen(false)
    }
    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [colorPopupOpen])

  const startTitleEdit = () => {
    titleFinishedRef.current = false
    setTitleDraft(list.title)
    setEditingTitle(true)
  }

  const finishTitleEdit = (save: boolean) => {
    if (titleFinishedRef.current) return
    titleFinishedRef.current = true
    setEditingTitle(false)
    if (save) {
      const title = titleDraft.trim()
      if (title && title !== list.title) renameList(list.id, title)
    }
  }

  const addTodoForm = (e: React.FormEvent) => {
    e.preventDefault()
    const title = input.trim()
    if (!title) return
    addTodo(list.id, title)
    setInput("")
  }

  const doneCount = React.useMemo(
    () => todos.filter((t) => t.completed).length,
    [todos]
  )
  const activeCount = todos.length - doneCount
  const progress =
    todos.length === 0 ? 0 : Math.round((doneCount / todos.length) * 100)

  const byCompletionTime = React.useCallback(
    (a: { completedAt: number | null }, b: { completedAt: number | null }) =>
      (a.completedAt ?? 0) - (b.completedAt ?? 0),
    []
  )

  const visibleTodos = React.useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.completed)
    if (filter === "done")
      return todos.filter((t) => t.completed).sort(byCompletionTime)
    const active = todos.filter((t) => !t.completed)
    const completed = todos.filter((t) => t.completed).sort(byCompletionTime)
    return [...active, ...completed]
  }, [todos, filter, byCompletionTime])

  const handleDropOnTodo = (targetId: string, placeAfter: boolean) => {
    if (!draggingId) return
    moveTodo(list.id, draggingId, targetId, placeAfter)
    setDraggingId(null)
  }

  return (
    <>
    <div
      className="flex h-full flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm"
      style={listTintStyle(list.color, 12)}
    >
      <div className="space-y-4 border-b border-border p-5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Task lists
        </button>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            {editingTitle ? (
              <div ref={titleRef} className="flex items-center gap-2">
                <Input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={() => finishTitleEdit(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") finishTitleEdit(true)
                    if (e.key === "Escape") finishTitleEdit(false)
                  }}
                  placeholder="List title..."
                  aria-label="List title"
                  className="h-8 max-w-55 md:text-sm"
                />
              </div>
            ) : (
              <div className="group/title flex items-center gap-2">
                <h2 className="truncate text-base font-semibold">{list.title}</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Edit list title"
                  className="shrink-0 opacity-70 transition-opacity group-hover/title:opacity-100"
                  onClick={startTitleEdit}
                >
                  <Pencil className="size-3.5 text-muted-foreground" />
                </Button>
              </div>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {todos.length > 0
                ? `${activeCount} open · ${doneCount} done`
                : "Add a task to this list"}
              {" · "}
              Created {formatDateTime(list.createdAt)}
            </p>
          </div>
          <Badge variant={progress === 100 ? "default" : "secondary"}>
            %{progress}
          </Badge>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${progress}%`,
              ...(list.color ? { backgroundColor: list.color } : {}),
            }}
          />
        </div>
      </div>

      <form onSubmit={addTodoForm} className="flex items-center gap-2 p-5 sm:px-6">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add a new task..."
          aria-label="New task"
          autoFocus
        />
        <Button type="submit" size="lg" className="h-8 shrink-0">
          <Plus className="size-4" />
          <span className="hidden sm:inline">Add</span>
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5 px-5 pb-4 sm:px-6">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="xs"
            variant={filter === f.value ? "secondary" : "ghost"}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
        <div className="ml-auto">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive dark:hover:text-red-400"
            onClick={() => clearCompletedTodos(list.id)}
            disabled={doneCount === 0}
          >
            Clear completed
          </Button>
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto border-t border-border"
        onDragOver={(e) => {
          if (!draggingId) return
          e.preventDefault()
          e.dataTransfer.dropEffect = "move"
        }}
        onDrop={(e) => {
          if (!draggingId) return
          e.preventDefault()
          const el = document.elementFromPoint(e.clientX, e.clientY)
          if (el?.closest("[data-todo-id]")) return
          moveTodoToEnd(list.id, draggingId)
          setDraggingId(null)
        }}
      >
        {visibleTodos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <ListTodo className="size-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {filter === "done"
                  ? "No completed tasks yet"
                  : filter === "active"
                    ? "No active tasks"
                    : "No tasks yet"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add your first task above to get started
              </p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {visibleTodos.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                isDragging={draggingId === todo.id}
                onToggle={(id) => toggleTodo(list.id, id)}
                onRename={(id, title) => renameTodo(list.id, id, title)}
                onDelete={(id) => deleteTodo(list.id, id)}
                onDragStart={(id) => setDraggingId(id)}
                onDragEnd={() => {
                  setDraggingId(null)
                }}
                onDropOn={handleDropOnTodo}
              />
            ))}
          </ul>
        )}
      </div>
    </div>

    <div ref={colorPopupRef} className="fixed right-4 top-28 z-40">
      <Button
        variant="secondary"
        size="icon"
        aria-label="Pick list color"
        aria-expanded={colorPopupOpen}
        className="relative"
        onClick={() => setColorPopupOpen((open) => !open)}
      >
        <PaintBucket className="size-4" />
        {list.color && (
          <span
            className="absolute -bottom-1 -right-1 size-3.5 rounded-full border border-card"
            style={{ backgroundColor: list.color }}
          />
        )}
      </Button>
      {colorPopupOpen && (
        <div className="absolute top-full right-0 mt-2 w-52 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md">
          <p className="text-xs font-medium text-muted-foreground">List color</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {LIST_COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color: ${c}`}
                onClick={() => setListColor(list.id, c)}
                className={`size-7 rounded-full border transition ${
                  list.color === c
                    ? "border-foreground ring-2 ring-foreground/30"
                    : "border-border hover:scale-110"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-foreground">
              <input
                type="color"
                value={list.color ?? "#888888"}
                onChange={(e) => setListColor(list.id, e.target.value)}
                className="size-6 cursor-pointer rounded border border-border bg-transparent"
                aria-label="Pick a custom color"
              />
              Custom
            </label>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={!list.color}
              onClick={() => setListColor(list.id, null)}
            >
              <X className="size-3" />
              Clear color
            </Button>
          </div>
        </div>
      )}
    </div>
    </>
  )
}

export { TaskListView }
