"use client"

import { GripVertical, StickyNote } from "lucide-react"

import { CardActionsBar } from "@/components/card-actions-bar"
import { listTintStyle } from "@/lib/list-colors"
import { copyNote, setNoteColor } from "@/lib/todo-store"
import type { Note } from "@/lib/todo-store"
import { formatDateTime } from "@/lib/utils"

interface NoteCardProps {
  note: Note
  index: number
  isDragging: boolean
  onOpen: (id: string) => void
  onTrash: (id: string) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
}

const PREVIEW_LENGTH = 160

function notePreviewText(content: string): string {
  const text = content
    .replace(/<\/(p|h1|h2|blockquote|li|div)>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
  if (text.length <= PREVIEW_LENGTH) return text
  return `${text.slice(0, PREVIEW_LENGTH)}…`
}

function NoteCard({
  note,
  index,
  isDragging,
  onOpen,
  onTrash,
  onDragStart,
  onDragEnd,
}: NoteCardProps) {
  const preview = notePreviewText(note.content)

  return (
    <div
      draggable
      data-card-id={note.id}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", note.id)
        onDragStart(note.id)
      }}
      onDragEnd={onDragEnd}
      className={`mb-4 break-inside-avoid transition-opacity ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div
        className="rounded-2xl border border-t-[3px] border-border border-t-primary bg-card text-card-foreground shadow-sm transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
        style={{
          ...listTintStyle(note.color, 18),
          ...(note.color ? { borderTopColor: note.color } : {}),
          animationDelay: `${Math.min(index, 12) * 45}ms`,
        }}
      >
        <button
          type="button"
          onClick={() => onOpen(note.id)}
          className="w-full cursor-grab p-5 text-left active:cursor-grabbing"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <GripVertical className="size-3.5 shrink-0 text-muted-foreground/50" />
              <StickyNote className="size-3.5 shrink-0 text-primary" />
              <h3 className="truncate text-sm font-semibold">{note.title}</h3>
            </div>
          </div>
          {preview ? (
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              {preview}
            </p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Empty note</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Created {formatDateTime(note.createdAt)}
          </p>
        </button>
        <CardActionsBar
          color={note.color}
          title={note.title}
          onSetColor={(c) => setNoteColor(note.id, c)}
          onCopy={() => copyNote(note.id)}
          onTrash={() => onTrash(note.id)}
        />
      </div>
    </div>
  )
}

export { NoteCard }
