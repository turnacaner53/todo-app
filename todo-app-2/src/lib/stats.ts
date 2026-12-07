import type { Todo } from "./types"

export function startOfDay(d: Date): number {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy.getTime()
}

export function endOfDay(d: Date): number {
  const copy = new Date(d)
  copy.setHours(23, 59, 59, 999)
  return copy.getTime()
}

/** Open tasks whose due date falls inside [start, end] (inclusive). */
export function countDueIn(
  open: Pick<Todo, "dueDate">[],
  start: number,
  end: number
): number {
  return open.filter(
    (t) => t.dueDate !== null && t.dueDate >= start && t.dueDate <= end
  ).length
}