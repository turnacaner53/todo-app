"use client"

import * as React from "react"
import { use } from "react"
import { useRouter } from "next/navigation"
import { StickyNote } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { NoteSkeleton } from "@/components/skeletons"
import { NoteView } from "@/components/note-view"
import { useClientMounted } from "@/lib/use-client-mounted"
import { useNotes, useStoreHydrated } from "@/lib/todo-store"

export default function NotePage({ params }: PageProps<"/note/[id]">) {
  const { id } = use(params)
  const router = useRouter()
  const mounted = useClientMounted()
  const hydrated = useStoreHydrated()
  const notes = useNotes()
  const note = notes.find((n) => n.id === id)

  React.useEffect(() => {
    if (mounted && hydrated && !note) router.replace("/")
  }, [mounted, hydrated, note, router])

  return (
    <AppShell>
      {note ? (
        <main className="mx-auto w-full max-w-2xl min-h-0 flex-1 px-4 pb-4 pt-4 sm:px-6">
          <NoteView key={note.id} note={note} onBack={() => router.push("/")} />
        </main>
      ) : mounted && hydrated ? (
        <main className="flex min-h-0 flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <StickyNote className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Note not found</p>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-2xl min-h-0 flex-1 px-4 pb-4 pt-4 sm:px-6">
          <NoteSkeleton />
        </main>
      )}
    </AppShell>
  )
}
