import type { CSSProperties } from "react"

export const LIST_COLOR_PALETTE: string[] = [
  "#38bdf8",
  "#2dd4bf",
  "#4ade80",
  "#facc15",
  "#fb923c",
  "#f87171",
  "#f472b6",
  "#a78bfa",
]

export function listTintStyle(
  color: string | null,
  strength = 14
): CSSProperties | undefined {
  if (!color) return undefined
  return {
    backgroundColor: `color-mix(in srgb, ${color} ${strength}%, transparent)`,
  }
}

export function listColorDotStyle(color: string | null): CSSProperties {
  return { backgroundColor: color ?? "transparent" }
}
