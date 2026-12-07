// Framework-free self-check for pure helpers (spec: no test framework).
// Run: node scripts/selfcheck.mjs
import assert from "node:assert/strict"

import {
  TRASH_RETENTION_MS,
  isWithinRetention,
  trashDaysLeft,
} from "../src/lib/trash.ts"
import { searchAll, stripHtml } from "../src/lib/search.ts"

const now = Date.now()

// Retention boundary: exactly 30 days is out, 30 days minus 1s is in.
assert.equal(isWithinRetention(now - TRASH_RETENTION_MS, now), false)
assert.equal(isWithinRetention(now - TRASH_RETENTION_MS + 1000, now), true)

// Days left: fresh entry shows 30, one-day-old shows 1.
assert.equal(trashDaysLeft(now, now), 30)
assert.equal(trashDaysLeft(now - 29 * 86400000, now), 1)

// stripHtml removes tags and collapses whitespace.
assert.equal(stripHtml("<h1>Hi</h1> <b>there</b>"), "Hi there")
assert.equal(stripHtml("<p>a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;</p>"), "a & b <c> \"d\" 'e'")

// searchAll finds matches across lists, notes (HTML stripped) and tasks.
const lists = [
  {
    id: "l1",
    title: "Buy milk",
    color: null,
    createdAt: 1,
    todos: [
      {
        id: "t1",
        title: "Buy eggs",
        completed: false,
        completedAt: null,
        createdAt: 2,
        dueDate: null,
        priority: "none",
      },
    ],
  },
]
const notes = [
  {
    id: "n1",
    title: "Shopping",
    content: "<p>please <b>buy</b> bread</p>",
    color: null,
    createdAt: 3,
  },
]

const hits = searchAll(lists, notes, "buy")
assert.equal(hits.length, 3)
assert.deepEqual(
  hits.map((h) => [h.kind, h.id]).sort(),
  [
    ["list", "l1"],
    ["note", "n1"],
    ["task", "t1"],
  ].sort()
)
const taskHit = hits.find((h) => h.kind === "task")
assert.equal(taskHit?.subtitle, "Buy milk")

assert.deepEqual(searchAll(lists, notes, ""), [])
assert.deepEqual(searchAll(lists, notes, "zzz-no-match"), [])

// stats: due-today must not count future due dates.
const { countDueIn, startOfDay, endOfDay } = await import(
  "../src/lib/stats.ts"
)
const day = 86400000
const today = startOfDay(new Date("2026-12-07T12:00:00"))
const open = [
  { dueDate: today + 3600000 }, // today
  { dueDate: today + day }, // tomorrow — must NOT count as due today
  { dueDate: null },
]
assert.equal(countDueIn(open, today, endOfDay(new Date(today))), 1)
assert.equal(countDueIn(open, today, today + day - 1), 1)
assert.equal(countDueIn(open, today + day, endOfDay(new Date(today + day))), 1)

console.log("selfcheck: all assertions passed")