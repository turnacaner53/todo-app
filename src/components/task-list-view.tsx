"use client"

import * as React from "react"
import {
  ArrowLeft,
  ListTodo,
  PaintBucket,
  Pencil,
  Plus,
  Trash2,
  Undo2,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TodoItem } from "@/components/todo-item"
import {
  addTodo,
  clearCompletedTodos,
  emptyTrash,
  moveTodo,
  moveToTrash,
  purgeTrashTodo,
  renameList,
  renameTodo,
  restoreTrashTodo,
  setListColor,
  toggleTodo,
  trashDaysLeft,
  useTrash,
} from "@/lib/todo-store"
import type { TaskList, Todo } from "@/lib/todo-store"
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
  const [trashHover, setTrashHover] = React.useState(false)
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [pendingTrash, setPendingTrash] = React.useState<Todo | null>(null)
  const titleRef = React.useRef<HTMLDivElement>(null)
  const titleFinishedRef = React.useRef(false)
  const colorPopupRef = React.useRef<HTMLDivElement>(null)
  const trashPopupRef = React.useRef<HTMLDivElement>(null)
  const todos = list.todos
  const trash = useTrash()

  React.useEffect(() => {
    if (!trashOpen) return
    const onMouseDown = (e: MouseEvent) => {
      if (
        trashPopupRef.current &&
        !trashPopupRef.current.contains(e.target as Node)
      ) {
        setTrashOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTrashOpen(false)
    }
    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [trashOpen])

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

  const visibleTodos = React.useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.completed)
    if (filter === "done") return todos.filter((t) => t.completed)
    return todos
  }, [todos, filter])

  const handleDropOnTodo = (targetId: string, placeAfter: boolean) => {
    if (!draggingId) return
    moveTodo(list.id, draggingId, targetId, placeAfter)
    setDraggingId(null)
  }

  const handleDropOnTrash = () => {
    setTrashHover(false)
    if (!draggingId) return
    const todo = todos.find((t) => t.id === draggingId)
    setDraggingId(null)
    if (todo) setPendingTrash(todo)
  }

  const confirmMoveToTrash = () => {
    if (pendingTrash) moveToTrash(list.id, pendingTrash.id)
    setPendingTrash(null)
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
            style={{ width: `${progress}%` }}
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
            className="text-muted-foreground hover:text-destructive"
            onClick={() => clearCompletedTodos(list.id)}
            disabled={doneCount === 0}
          >
            Clear completed
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-border">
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
                onDragStart={(id) => setDraggingId(id)}
                onDragEnd={() => {
                  setDraggingId(null)
                  setTrashHover(false)
                }}
                onDropOn={handleDropOnTodo}
              />
            ))}
          </ul>
        )}
      </div>
    </div>

    <div
      ref={colorPopupRef}
      className="fixed right-4 top-28 z-40 flex flex-col items-center"
    >
      {colorPopupOpen && (
        <div className="mb-2 w-52 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md">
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
    </div>

    <div
      ref={trashPopupRef}
      className="fixed right-4 bottom-14 z-40 flex flex-col items-end"
    >
      {trashOpen && (
        <div className="mb-2 w-80 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Trash · {trash.length} item{trash.length === 1 ? "" : "s"}
            </p>
            {trash.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-muted-foreground hover:text-destructive"
                onClick={emptyTrash}
              >
                Empty trash
              </Button>
            )}
          </div>
          {trash.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Tasks you drop here will appear in this trash for 30 days
            </p>
          ) : (
            <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {trash.map((item) => (
                <li
                  key={`${item.id}-${item.deletedAt}`}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-muted-foreground line-through">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground/70">
                      {trashDaysLeft(item.deletedAt)} day
                      {trashDaysLeft(item.deletedAt) === 1 ? "" : "s"} left
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Restore ${item.title}`}
                    onClick={() => restoreTrashTodo(item.id)}
                  >
                    <Undo2 className="size-3.5 text-muted-foreground" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${item.title} forever`}
                    className="hover:text-destructive"
                    onClick={() => purgeTrashTodo(item.id)}
                  >
                    <X className="size-3.5 text-muted-foreground" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <Button
        variant="secondary"
        size="icon-lg"
        aria-label="Open trash"
        aria-expanded={trashOpen}
        className={`relative shadow-md transition-transform ${
          trashHover ? "scale-110 ring-2 ring-destructive/60" : ""
        }`}
        onDragOver={(e) => {
          if (!draggingId) return
          e.preventDefault()
          e.dataTransfer.dropEffect = "move"
          setTrashHover(true)
        }}
        onDragLeave={() => setTrashHover(false)}
        onDrop={(e) => {
          e.preventDefault()
          handleDropOnTrash()
        }}
        onClick={() => setTrashOpen((open) => !open)}
      >
        <Trash2
          className={`size-4 ${trashHover ? "text-destructive" : ""}`}
        />
        {trash.length > 0 && (
          <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
            {trash.length}
          </span>
        )}
      </Button>
    </div>

    {pendingTrash && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={() => setPendingTrash(null)}
      >
        <div
          className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-sm font-semibold">Move to trash?</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            &quot;{pendingTrash.title}&quot; will be moved to the trash and
            permanently deleted after 30 days.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPendingTrash(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmMoveToTrash}
            >
              Move to trash
            </Button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}

export { TaskListView }
