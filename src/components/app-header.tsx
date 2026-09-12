"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ListTodo, Plus, StickyNote } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { addList, addNote } from "@/lib/todo-store"
import { useClientMounted } from "@/lib/use-client-mounted"

function todayLabel() {
  try {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  } catch {
    return ""
  }
}

function AppHeader() {
  const mounted = useClientMounted()
  const router = useRouter()

  const startNewList = () => {
    router.push(`/list/${addList("New tasks")}`)
  }

  const startNewNote = () => {
    router.push(`/note/${addNote("New note")}`)
  }

  return (
    <header className="header-surface relative flex items-center justify-between gap-3 overflow-hidden border-b border-primary-foreground/15 px-4 pb-4 pt-2 text-primary-foreground shadow-lg sm:px-6"
      style={{
        backgroundImage:
          "linear-gradient(135deg, color-mix(in oklab, var(--primary) 96%, black) 0%, var(--primary) 55%, oklch(0.55 0.16 264) 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 size-64 rounded-full bg-sky-300/10 blur-3xl"
      />

      <div className="relative flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 shadow-md ring-1 ring-white/25 backdrop-blur-sm">
          <ListTodo className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold leading-tight tracking-wide">Todo</h1>
          <span className="block text-xs font-medium text-white/65">
            {mounted ? todayLabel() : "\u00A0"}
          </span>
        </div>
      </div>

      <div className="relative flex items-center gap-2">
        <Button
          variant="ghost"
          className="bg-white/10 text-primary-foreground shadow-sm ring-1 ring-white/15 hover:bg-white/20 hover:text-primary-foreground"
          onClick={startNewList}
        >
          <Plus className="size-4" />
          <span className="hidden sm:inline">New task list</span>
        </Button>
        <Button
          variant="ghost"
          className="bg-white/10 text-primary-foreground shadow-sm ring-1 ring-white/15 hover:bg-white/20 hover:text-primary-foreground"
          onClick={startNewNote}
        >
          <StickyNote className="size-4" />
          <span className="hidden sm:inline">New note</span>
        </Button>
        <ThemeToggle />
      </div>
    </header>
  )
}

export { AppHeader }
