"use client"

import * as React from "react"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { TextStyle, FontSize } from "@tiptap/extension-text-style"
import {
  ArrowLeft,
  Bold,
  Heading1,
  Heading2,
  Italic,
  PaintBucket,
  Underline,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { LIST_COLOR_PALETTE, listTintStyle } from "@/lib/list-colors"
import { renameNote, setNoteColor, updateNoteContent } from "@/lib/todo-store"
import type { Note } from "@/lib/todo-store"

const DEFAULT_FONT_SIZE_PT = "10"
const FONT_SIZES_PT = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48]

const SAVE_DEBOUNCE_MS = 300

interface ToolbarState {
  heading1: boolean
  heading2: boolean
  bold: boolean
  italic: boolean
  underline: boolean
  fontSize: string | null
}

const EMPTY_TOOLBAR_STATE: ToolbarState = {
  heading1: false,
  heading2: false,
  bold: false,
  italic: false,
  underline: false,
  fontSize: null,
}

function NoteView({ note, onBack }: { note: Note; onBack: () => void }) {
  const [titleDraft, setTitleDraft] = React.useState(note.title)
  const [colorPopupOpen, setColorPopupOpen] = React.useState(false)
  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestHtmlRef = React.useRef(note.content)
  const dirtyRef = React.useRef(false)
  const colorPopupRef = React.useRef<HTMLDivElement>(null)

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2] },
        }),
        TextStyle,
        FontSize,
      ],
      content: note.content,
      immediatelyRender: true,
      onUpdate: ({ editor: e }) => {
        latestHtmlRef.current = e.getHTML()
        dirtyRef.current = true
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        saveTimerRef.current = setTimeout(() => {
          dirtyRef.current = false
          updateNoteContent(note.id, latestHtmlRef.current)
        }, SAVE_DEBOUNCE_MS)
      },
    },
    [note.id]
  )

  React.useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      if (dirtyRef.current) updateNoteContent(note.id, latestHtmlRef.current)
    }
  }, [note.id])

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

  const toolbar = useEditorState({
    editor,
    selector: ({ editor: e }): ToolbarState => {
      if (!e) return EMPTY_TOOLBAR_STATE
      return {
        heading1: e.isActive("heading", { level: 1 }),
        heading2: e.isActive("heading", { level: 2 }),
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        fontSize: (e.getAttributes("textStyle").fontSize as string | null) ?? null,
      }
    },
  })

  const commitTitle = () => {
    const title = titleDraft.trim()
    if (title && title !== note.title) renameNote(note.id, title)
    else setTitleDraft(note.title)
  }

  const toggleHeading = (level: 1 | 2) => {
    editor?.chain().focus().toggleHeading({ level }).run()
  }

  const changeFontSize = (value: string) => {
    editor?.chain().focus().setFontSize(`${value}pt`).run()
  }

  const toolbarButtonClass = (active: boolean) =>
    `text-muted-foreground ${
      active ? "bg-muted text-foreground" : "hover:text-foreground"
    }`

  const currentFontSize =
    toolbar.fontSize?.match(/^(\d+(?:\.\d+)?)pt$/)?.[1] ?? DEFAULT_FONT_SIZE_PT

  return (
    <>
    <div
      className="flex h-full flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-sm"
      style={listTintStyle(note.color, 12)}
    >
      <div className="space-y-3 border-b border-border p-5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Notes
        </button>
        <input
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitTitle()
            if (e.key === "Escape") setTitleDraft(note.title)
          }}
          placeholder="Note title..."
          aria-label="Note title"
          className="w-full bg-transparent text-lg font-semibold text-foreground outline-none placeholder:text-muted-foreground/60"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1 border-b border-border px-5 py-2 sm:px-6">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Heading 1"
          aria-pressed={toolbar.heading1}
          className={toolbarButtonClass(toolbar.heading1)}
          onClick={() => toggleHeading(1)}
        >
          <Heading1 className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Heading 2"
          aria-pressed={toolbar.heading2}
          className={toolbarButtonClass(toolbar.heading2)}
          onClick={() => toggleHeading(2)}
        >
          <Heading2 className="size-4" />
        </Button>
        <span className="mx-1 h-4 w-px bg-border" />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Bold"
          aria-pressed={toolbar.bold}
          className={toolbarButtonClass(toolbar.bold)}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Italic"
          aria-pressed={toolbar.italic}
          className={toolbarButtonClass(toolbar.italic)}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Underline"
          aria-pressed={toolbar.underline}
          className={toolbarButtonClass(toolbar.underline)}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-4" />
        </Button>
        <span className="mx-1 h-4 w-px bg-border" />
        <select
          value={currentFontSize}
          onChange={(e) => changeFontSize(e.target.value)}
          aria-label="Font size"
          className="h-7 rounded-md border border-border bg-background px-1.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {FONT_SIZES_PT.map((pt) => (
            <option key={pt} value={pt}>
              {pt}pt
            </option>
          ))}
        </select>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <EditorContent editor={editor} className="note-editor h-full" />
      </div>
    </div>

    <div
      ref={colorPopupRef}
      className="fixed right-4 top-28 z-40 flex flex-col items-center"
    >
      {colorPopupOpen && (
        <div className="mb-2 w-52 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-md">
          <p className="text-xs font-medium text-muted-foreground">Note color</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {LIST_COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color: ${c}`}
                onClick={() => setNoteColor(note.id, c)}
                className={`size-7 rounded-full border transition ${
                  note.color === c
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
                value={note.color ?? "#888888"}
                onChange={(e) => setNoteColor(note.id, e.target.value)}
                className="size-6 cursor-pointer rounded border border-border bg-transparent"
                aria-label="Pick a custom color"
              />
              Custom
            </label>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={!note.color}
              onClick={() => setNoteColor(note.id, null)}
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
        aria-label="Pick note color"
        aria-expanded={colorPopupOpen}
        className="relative"
        onClick={() => setColorPopupOpen((open) => !open)}
      >
        <PaintBucket className="size-4" />
        {note.color && (
          <span
            className="absolute -bottom-1 -right-1 size-3.5 rounded-full border border-card"
            style={{ backgroundColor: note.color }}
          />
        )}
      </Button>
    </div>
    </>
  )
}

export { NoteView }
