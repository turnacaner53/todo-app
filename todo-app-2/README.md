# Todo App 2

A local-first workspace for task lists and notes — built as a capability
demonstration for **Qwen4**: same product surface as `../todo-app`, a different
design model (sidebar workspace instead of masonry dashboard), and a different
UI layer: [UI SDK](https://ui-sdk.dev) (`@ui-sdk/react` + `@ui-sdk/core`, Vercel
Labs beta) instead of shadcn/ui. Every behavior — keyboard navigation, focus,
popups, drag reorder, toasts, confirms — comes from UI SDK primitives styled
with Tailwind CSS v4.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · UI SDK (behaviors +
components, unstyled) · Tiptap 3 · Dexie (IndexedDB) · next-themes ·
lucide-react. No backend, no shadcn/ui, no Base UI.

## Run it

```bash
npm install
npm run dev        # http://localhost:3001
```

Other scripts: `npm run build`, `npm start`, `npm run lint`,
`node scripts/selfcheck.mjs` (framework-free checks for pure helpers).

## What it does

- **Workspace shell**: persistent sidebar (lists, notes, trash with live
  count), top bar with global search, command palette and help.
- **Task lists**: add, inline-rename, complete, delete; drag to reorder;
  filters all / active / done; clear completed; per-list color (8-color
  palette); progress bar; per-task **priority** (none/low/medium/high) and
  **due dates** with overdue highlighting.
- **Notes**: rich text (Tiptap: H1/H2, bold, italic, underline, 12 font sizes
  8–48 pt), inline title, per-note color, auto-save with unmount flush.
- **Trash**: tasks, lists and notes kept 30 days; restore, purge, empty with
  confirm dialog.
- **Command palette (Ctrl/⌘ K)**: actions, lists, notes and tasks in one
  searchable list. **Global search** matches task titles, list titles and note
  titles/body (HTML stripped).
- **Keyboard shortcuts**: `Ctrl/⌘ K` palette, `N` new task, `/` search,
  `?` help, `Esc` close.
- **Undo**: destructive actions raise a toast with an Undo action.
- **Themes**: light / dark / system via next-themes.

## Storage

All data lives in IndexedDB through Dexie, database `todo-app-2` — isolated
from `../todo-app`'s `todo-app` database (different origin and name). No data
is migrated or shared.

## Agent bridge

UI SDK ships an agent bridge: `createAgent()` from `@ui-sdk/react/agent`
exposes `snapshot()` and actions over every mounted component. In dev builds
the app exposes it as `window.uiAgent`, so a console agent can read the page
and drive it without clicks. See
`node_modules/@ui-sdk/react/docs/agents.md` (WebMCP included).

## Project docs

- `docs/superpowers/specs/2026-12-07-todo-app-2-design.md` — design
- `docs/superpowers/plans/2026-12-07-todo-app-2.md` — implementation plan
- `docs/ui-sdk-mapping.md` — which UI SDK component/behavior each UI need uses
- `AGENTS.md` — rules for agents working in this repo