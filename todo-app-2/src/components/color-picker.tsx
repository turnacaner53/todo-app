"use client"

import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover"

import { LIST_COLOR_PALETTE, listColorDotStyle } from "@/lib/colors"

export function ColorPicker({
  value,
  onChange,
  label = "Color",
}: {
  value: string | null
  onChange: (color: string | null) => void
  label?: string
}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${label} picker`}
        className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border hover:bg-muted"
      >
        <span
          aria-hidden
          className="size-3 rounded-full"
          style={listColorDotStyle(value)}
        />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="grid grid-cols-4 gap-1.5">
          {LIST_COLOR_PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Set ${label} ${color}`}
              onClick={() => onChange(color)}
              className="size-6 rounded-full ring-accent hover:ring-2"
              style={{ backgroundColor: color }}
            />
          ))}
          <button
            type="button"
            onClick={() => onChange(null)}
            className="col-span-4 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
          >
            None
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}