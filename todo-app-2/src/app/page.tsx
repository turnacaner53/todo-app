"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarClock, CircleAlert, ListChecks } from "lucide-react"

import { countDueIn, endOfDay } from "@/lib/stats"
import { listTintStyle } from "@/lib/colors"
import { addTodo, useLists, useStoreHydrated } from "@/lib/store"

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export default function OverviewPage() {
  const hydrated = useStoreHydrated()
  const lists = useLists()
  const [title, setTitle] = useState("")
  // Next 16 blocks Date reads during prerender; resolve after mount.
  const [todayStart, setTodayStart] = useState<number | null>(null)
  useEffect(() => {
    const id = window.setTimeout(() => setTodayStart(startOfToday()), 0)
    return () => window.clearTimeout(id)
  }, [])

  const todos = lists.flatMap((l) => l.todos)
  const open = todos.filter((t) => !t.completed)
  const dueToday =
    todayStart === null
      ? 0
      : countDueIn(open, todayStart, endOfDay(new Date(todayStart)))
  const overdue =
    todayStart === null
      ? 0
      : open.filter(
          (t) => t.dueDate !== null && t.dueDate < todayStart
        ).length
  const recent = [...lists]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3)
  const quickAddTarget = [...lists].sort((a, b) => b.createdAt - a.createdAt)[0]

  if (!hydrated) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-sm text-muted-foreground">
          {open.length} open task{open.length === 1 ? "" : "s"} across{" "}
          {lists.length} list{lists.length === 1 ? "" : "s"}
        </p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <ListChecks className="mb-2 size-4 text-accent" />
          <p className="text-xl font-semibold">{open.length}</p>
          <p className="text-xs text-muted-foreground">Open tasks</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <CalendarClock className="mb-2 size-4 text-accent" />
          <p className="text-xl font-semibold">{dueToday}</p>
          <p className="text-xs text-muted-foreground">Due today</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <CircleAlert className="mb-2 size-4 text-danger" />
          <p className="text-xl font-semibold">{overdue}</p>
          <p className="text-xs text-muted-foreground">Overdue</p>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Quick add</h2>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const value = title.trim()
            if (!value || !quickAddTarget) return
            addTodo(quickAddTarget.id, value)
            setTitle("")
          }}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              quickAddTarget
                ? `Add to "${quickAddTarget.title}"…`
                : "Create a list first"
            }
            disabled={!quickAddTarget}
            className="h-9 flex-1 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!quickAddTarget || !title.trim()}
            className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-50"
          >
            Add
          </button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Recent lists</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No lists yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {recent.map((list) => {
              const done = list.todos.filter((t) => t.completed).length
              return (
                <Link
                  key={list.id}
                  href={`/list/${list.id}`}
                  className="rounded-lg border border-border bg-card p-4 hover:border-accent"
                  style={listTintStyle(list.color, 8)}
                >
                  <p className="truncate text-sm font-medium">{list.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {done}/{list.todos.length} done
                  </p>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}