"use client"

import { NoteView } from "@/components/note-view"
import { useStoreHydrated } from "@/lib/store"

export function NotePageClient({ noteId }: { noteId: string }) {
  const hydrated = useStoreHydrated()
  // The Tiptap editor mounts once, so it must mount after the store hydrates.
  if (!hydrated) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>
  }
  // key forces a fresh editor per note: param changes must not reuse state.
  return <NoteView key={noteId} noteId={noteId} />
}