"use client"

import * as React from "react"
import { Copy, MoreHorizontal, PaintBucket, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LIST_COLOR_PALETTE } from "@/lib/list-colors"

interface CardActionsBarProps {
  color: string | null
  title: string
  onSetColor: (color: string | null) => void
  onCopy: () => void
  onTrash: () => void
}

type Popup = { kind: "color" | "menu"; dir: "up" | "down" } | null

const OPEN_SPACE_ABOVE = 220

function CardActionsBar({
  color,
  title,
  onSetColor,
  onCopy,
  onTrash,
}: CardActionsBarProps) {
  const [popup, setPopup] = React.useState<Popup>(null)
  const barRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!popup) return
    const onMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setPopup(null)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopup(null)
    }
    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [popup])

  const togglePopup = (kind: "color" | "menu", e: React.MouseEvent<HTMLButtonElement>) => {
    if (popup?.kind === kind) {
      setPopup(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const dir: "up" | "down" =
      rect.top > OPEN_SPACE_ABOVE ? "up" : "down"
    setPopup({ kind, dir })
  }

  const popupPositionClass = (dir: "up" | "down") =>
    dir === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"

  return (
    <div
      ref={barRef}
      className="flex items-center justify-between gap-1 border-t border-border/70 px-2 py-1"
    >
      <div className="relative">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Change ${title} color`}
          aria-expanded={popup?.kind === "color"}
          className="relative text-muted-foreground"
          onClick={(e) => togglePopup("color", e)}
        >
          <PaintBucket className="size-4" />
          {color && (
            <span
              className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border border-card"
              style={{ backgroundColor: color }}
            />
          )}
        </Button>
        {popup?.kind === "color" && (
          <div
            className={`absolute left-0 z-30 w-44 rounded-xl border border-border bg-card p-2.5 text-card-foreground shadow-md ${popupPositionClass(popup.dir)}`}
          >
            <p className="text-xs font-medium text-muted-foreground">Color</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {LIST_COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color: ${c}`}
                  onClick={() => {
                    onSetColor(c)
                    setPopup(null)
                  }}
                  className={`size-6 rounded-full border transition ${
                    color === c
                      ? "border-foreground ring-2 ring-foreground/30"
                      : "border-border hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-foreground">
                <input
                  type="color"
                  value={color ?? "#888888"}
                  onChange={(e) => onSetColor(e.target.value)}
                  className="size-6 cursor-pointer rounded border border-border bg-transparent"
                  aria-label="Pick a custom color"
                />
                Custom
              </label>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={!color}
                onClick={() => {
                  onSetColor(null)
                  setPopup(null)
                }}
              >
                <X className="size-3" />
                Clear
              </Button>
            </div>
          </div>
        )}
      </div>
      <div className="relative">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${title} options`}
          aria-expanded={popup?.kind === "menu"}
          className="text-muted-foreground"
          onClick={(e) => togglePopup("menu", e)}
        >
          <MoreHorizontal className="size-4" />
        </Button>
        {popup?.kind === "menu" && (
          <div
            className={`absolute right-0 z-30 w-40 rounded-xl border border-border bg-card p-1 text-card-foreground shadow-md ${popupPositionClass(popup.dir)}`}
          >
            <button
              type="button"
              onClick={() => {
                setPopup(null)
                onCopy()
              }}
              className="flex w-full items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-foreground transition hover:bg-muted"
            >
              <Copy className="size-4" />
              Copy
            </button>
            <button
              type="button"
              onClick={() => {
                setPopup(null)
                onTrash()
              }}
              className="flex w-full items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm text-destructive transition hover:bg-muted dark:text-red-400"
            >
              <Trash2 className="size-4" />
              Move to trash
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export { CardActionsBar }
