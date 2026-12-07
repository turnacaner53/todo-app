"use client"

import { useEffect, useRef, useState } from "react"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { FontSize, TextStyle } from "@tiptap/extension-text-style"
import { Trash2 } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"

import { listTintStyle } from "@/lib/colors"
import {
  deleteNoteToTrash,
  renameNote,
  restoreTrashedNote,
  setNoteColor,
  updateNoteContent,
  useNotes,
} from "@/lib/store"
import { offerUndo } from "@/lib/undo"
import { ColorPicker } from "@/components/color-picker"

const FONT_SIZES_PT = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48]

const FONT_ITEMS = FONT_SIZES_PT.map((pt) => ({
  value: String(pt),
  label: `${pt}pt`,
}))

function ToolbarButton({
  active,
  label,
  onClick,
  children,
}: {
  active?: boolean
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={
        "rounded-md px-2 py-1 text-xs font-medium hover:bg-muted " +
        (active ? "bg-muted text-foreground" : "text-muted-foreground")
      }
    >
      {children}
    </button>
  )
}

export function NoteView({ noteId }: { noteId: string }) {
  const notes = useNotes()
  const note = notes.find((n) => n.id === noteId)
  const [titleDraft, setTitleDraft] = useState("")
  const [editingTitle, setEditingTitle] = useState(false)
  const pending = useRef<string | null>(null)
  const timer = useRef<number | null>(null)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, TextStyle, FontSize],
    content: note?.content ?? "",
    editorProps: {
      attributes: { class: "tiptap min-h-64 px-4 py-3 text-sm outline-none" },
    },
    onUpdate: ({ editor: instance }) => {
      pending.current = instance.getHTML()
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        if (pending.current !== null) updateNoteContent(noteId, pending.current)
        pending.current = null
        timer.current = null
      }, 300)
    },
  })

  // Flush a pending edit if the component unmounts inside the debounce window.
  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      if (pending.current !== null) updateNoteContent(noteId, pending.current)
      pending.current = null
    }
  }, [noteId])

  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) =>
      instance
        ? {
            bold: instance.isActive("bold"),
            italic: instance.isActive("italic"),
            underline: instance.isActive("underline"),
            h1: instance.isActive("heading", { level: 1 }),
            h2: instance.isActive("heading", { level: 2 }),
            fontSize:
              (instance.getAttributes("textStyle").fontSize as string | null) ??
              null,
          }
        : null,
  })

  if (!note) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        This note no longer exists.
      </div>
    )
  }

  const commitTitle = () => {
    setEditingTitle(false)
    const value = titleDraft.trim()
    if (value && value !== note.title) renameNote(note.id, value)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-8">
      <header
        className="space-y-3 rounded-lg border border-border bg-card p-4"
        style={listTintStyle(note.color, 8)}
      >
        <div className="flex items-center gap-2">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTitle()
                if (e.key === "Escape") setEditingTitle(false)
              }}
              aria-label="Note title"
              className="min-w-0 flex-1 rounded-md bg-transparent px-1 text-xl font-semibold outline-none ring-1 ring-accent"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(note.title)
                setEditingTitle(true)
              }}
              className="min-w-0 flex-1 truncate text-left text-xl font-semibold"
            >
              {note.title}
            </button>
          )}
          <ColorPicker
            value={note.color}
            onChange={(color) => setNoteColor(note.id, color)}
            label="Note"
          />
          <button
            type="button"
            aria-label="Delete note"
            onClick={() => {
              const trashId = deleteNoteToTrash(note.id)
              if (trashId)
                offerUndo("Note moved to trash", () =>
                  restoreTrashedNote(trashId)
                )
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1 border-t border-border pt-3">
          <ToolbarButton
            label="Heading 1"
            active={state?.h1}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            H1
          </ToolbarButton>
          <ToolbarButton
            label="Heading 2"
            active={state?.h2}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            H2
          </ToolbarButton>
          <ToolbarButton
            label="Bold"
            active={state?.bold}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            B
          </ToolbarButton>
          <ToolbarButton
            label="Italic"
            active={state?.italic}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            I
          </ToolbarButton>
          <ToolbarButton
            label="Underline"
            active={state?.underline}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            U
          </ToolbarButton>
          <Select
            items={FONT_ITEMS}
            value={state?.fontSize ?? undefined}
            onValueChange={(value) => {
              if (value) editor?.chain().focus().setFontSize(`${value}pt`).run()
            }}
          >
            <SelectTrigger
              aria-label="Font size"
              className="h-7 w-20 rounded-md border-border bg-transparent px-2 text-xs"
            >
              <SelectValue placeholder="Size" />
            </SelectTrigger>
            <SelectContent className="border-border bg-popover text-popover-foreground">
              {FONT_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>
      <div
        className="rounded-lg border border-border bg-card"
        style={listTintStyle(note.color, 5)}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}