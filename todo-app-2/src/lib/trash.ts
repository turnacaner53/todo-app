export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

export function isWithinRetention(deletedAt: number, now = Date.now()): boolean {
  return now - deletedAt < TRASH_RETENTION_MS
}

export function trashDaysLeft(deletedAt: number, now = Date.now()): number {
  const DAY_MS = 24 * 60 * 60 * 1000
  return Math.max(0, 30 - Math.floor((now - deletedAt) / DAY_MS))
}