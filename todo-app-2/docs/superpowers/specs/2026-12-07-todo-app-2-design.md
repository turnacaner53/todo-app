# Todo App 2 — Design

Date: 2026-12-07
Status: approved direction (A — Workspace), pending builder check

## Intent and why

Rebuild the existing local-first todo app (`../todo-app`) from scratch in `todo-app-2` as a
demonstration of what Qwen4 can build. Same product surface, a different design model
(workspace layout instead of masonry dashboard), and a different UI layer: UI SDK
(`@ui-sdk/react` + `@ui-sdk/core`, Vercel Labs beta) replaces shadcn/ui and copied
Base UI components. Feature parity plus a small set of new features. The app stays a
capability yardstick: small enough to build in one sitting, real enough to exercise
state management, rich text, drag and drop, and an agent-friendly UI layer.

## Goals

- Feature parity with todo-app:
  - Multiple task lists; create, rename, delete (to trash)
  - Todos: add, inline rename, complete, delete (to trash), drag reorder
  - Filters all / active / done; clear completed
  - Per-list color (8-color palette + custom picker)
  - Notes: rich text editing (Tiptap 3: H1/H2, bold, italic, underline, font size 8–48 pt),
    editable title, auto-save (~300 ms debounce), per-note color
  - Trash: todos + lists + notes, 30-day retention, restore / purge / empty, live count
  - Themes: light / dark / system (next-themes)
  - Local-first storage in IndexedDB (Dexie), no backend
- New design model: persistent left sidebar (lists, notes, trash), main pane, top bar
  with search and command palette entry. Linear/Things-style workspace.
- UI SDK is the only component/behavior layer. No shadcn/ui components copied into the
  repo, no `@base-ui/react` dependency.
- New features (all 7 confirmed in scope — user said "add features if you want" and
  asked to demonstrate capability; builder check 2026-12-07):
  1. Cmd+K command palette (navigate, create, toggle theme, open trash)
  2. Global search over task titles and note titles/content
  3. Due dates on todos (date picker UI, overdue highlighting)
  4. Priority on todos (none / low / medium / high)
  5. Per-list progress (done/total + bar) and a small overview home (stats + quick add)
  6. Undo toast on destructive actions (delete todo/list/note, clear completed)
  7. Keyboard shortcuts with a help dialog
- Agent-friendliness demonstrated: ui-sdk skill referenced in AGENTS.md; if the package
  exposes WebMCP/agent bridge (`createAgent`), wire a minimal usage note or demo hook.

## Non-goals

- No backend, auth, sync, collaboration, cloud, or mobile app.
- No data migration from todo-app. Different dev port = different IndexedDB origin, so
  data does not collide. An import path can be added later if asked.
- No shadcn/ui components anywhere in the new repo.

## Anti-goals

- Do not clone the masonry dashboard layout or its card visuals.
- Do not add scope beyond the list above (no recurring tasks, no calendar view, no
  tags/labels system, no plugins).

## Constraints

- Next.js 16.3.x, React 19.2.x, TypeScript, Tailwind CSS v4 — same majors as todo-app.
  This Next version has breaking changes vs older docs: read the relevant guides in
  `node_modules/next/dist/docs/` before writing code (per repo AGENTS.md rule).
- UI SDK is beta (0.1.x-beta, Apache-2.0). Pin exact installed versions. Before writing
  any UI SDK code, read `node_modules/@ui-sdk/react/docs/llms.txt` and only the needed
  component pages; search `docs/core.md` by heading for custom behaviors. APIs may
  change; the bundled docs are the source of truth.
- Setup contract from UI SDK docs: `npm install @ui-sdk/react @ui-sdk/core`; first line
  of `app/globals.css` is `@layer ui-sdk;` above the Tailwind import; React 19 required.
- Local-first: all state in IndexedDB via Dexie; SSR-safe (no `window` at module scope;
  hydration gated like todo-app's `useSyncExternalStore` store).
- Dev server on port 3001 (todo-app uses 3000).

## Approaches

- **A — Workspace (chosen).** Persistent sidebar + main pane + top bar. Trades: more
  chrome than a single column, but navigation is fast, lists/notes/trash get first-class
  nav, the editor gets a real page, and Cmd+K fits naturally. User picked A.
- **B — Command-first.** Nearly empty screen, everything through Cmd+K + a quick-add
  bar. Rejected: browsing lists/notes becomes weak, first impression is an empty box.
- **C — Kanban board.** Columns per status. Rejected: notes do not fit a column model,
  and it drops the list-centric concept the product is built around.

## Architecture

### Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
`@ui-sdk/react` + `@ui-sdk/core` · Dexie 4 · Tiptap 3 · next-themes · lucide-react ·
class-variance-authority + clsx + tailwind-merge · tw-animate-css.
(`shadcn` and `@base-ui/react` packages are NOT used.)

### Routes

- `/` — Overview: stats (open tasks, due today, overdue), recent lists, quick add.
- `/list/[id]` — List detail: header (rename, color, progress), filters, task rows.
- `/note/[id]` — Note editor: title, Tiptap toolbar + editor, color.
- `/trash` — Trash page: todos, lists, notes with restore/purge; empty-trash action.
- Sidebar is a client component in the root layout, visible on all routes; top bar
  carries search + palette trigger + theme toggle.

### Data layer (new Dexie DB, name `todo-app-2`)

```ts
Todo      { id, title, completed, completedAt, createdAt,
            dueDate: number | null,        // ms epoch, null = none
            priority: "none"|"low"|"medium"|"high" }
TaskList  { id, title, color: string|null, createdAt, todos: Todo[] }
Note      { id, title, content: string,    // Tiptap HTML, same as todo-app
            color: string|null, createdAt }
// trash mirrors: trash, trashLists, trashNotes (+ deletedAt)
// meta: key/value (list-order, note-order) — no item-order (masonry leftover, dropped)
```

- Search is derived client-side over hydrated data (no index table); note matching
  strips HTML tags from `content`.
- Quick-add (palette / overview) targets the most recently created list.
- No test framework (matches reference app); verification is build + lint + manual
  smoke (+ optional agent-bridge script).
- Build starts with `git init` in todo-app-2.
- Store pattern mirrors todo-app: module-level snapshots, `useSyncExternalStore`,
  serialized write queue, `meta`-persisted ordering, hydration on first client render.
  Rebuilt fresh, not copied line-for-line; simpler where the workspace model removes
  need (e.g. no unified masonry order — sidebar order only).

### UI layer

- `globals.css`: `@layer ui-sdk;` first; Tailwind v4 `@import`; theme tokens (OKLCH
  CSS variables), neutral base with one accent; medium radius; font via next/font
  (Geist or Inter — builder's call).
- UI mapping (final names/APIs from the installed package docs — builder's job):
  - Task row: checkbox + inline title edit + menu (priority, due date, delete) +
    drag handle → UI SDK behaviors: `createInlineEdit`, `createPopup`/Menu,
    `createReorder`/`bindDrag`, Shortcuts behavior
  - Filters: Tabs behavior
  - Color picker: popup with swatches (custom primitive over `createPopup`)
  - Due date: UI SDK Date Picker component
  - Command palette: custom primitive over `createPopup` + `createTypeahead` +
    `createSelection` (or the closest shipped component if one exists)
  - Undo toast: UI SDK toast component if shipped; otherwise a small layer/popup
    primitive with a timer action
  - Help dialog, confirm-empty-trash dialog: UI SDK Dialog if shipped, else popup layer
- Keyboard shortcuts (Shortcuts behavior): `Cmd/Ctrl+K` palette, `N` new todo in
  current list, `/` focus search, `Esc` close overlays, `?` help dialog.
- Themes stay on next-themes only (do not run UI SDK `createColorScheme` alongside).

### Project structure (planned)

```
todo-app-2/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # ThemeProvider + sidebar shell
│   │   ├── page.tsx            # Overview
│   │   ├── globals.css
│   │   ├── list/[id]/page.tsx
│   │   ├── note/[id]/page.tsx
│   │   └── trash/page.tsx
│   ├── components/             # app UI built on ui-sdk parts
│   └── lib/                    # db.ts, store.ts, colors, shortcuts, hooks
├── AGENTS.md                   # includes ui-sdk doc-reading rule
├── components.json             # not needed (no shadcn) — omit
└── package.json
```

## Left to the builder

- Exact UI SDK component inventory and APIs: read the bundled docs after install and
  map each UI need above to a shipped component or a custom primitive.
- Tiptap toolbar: custom buttons styled with Tailwind + UI SDK tooltips/menu as needed.
- Visual tokens (exact colors, spacing scale, sidebar width) and empty-state art.
- Whether to include the agent-bridge demo beyond an AGENTS.md note (stretch).

## Risks

- UI SDK beta API churn → pin versions, read bundled docs before each component, keep
  custom primitives thin.
- Next 16 breaking changes vs training data → read `node_modules/next/dist/docs/`
  guides before writing routing/config code.
- Tiptap 3 + React 19 SSR quirks → editor mounted client-only, same as todo-app.

## Verification

- `npm run build` and `npm run lint` pass.
- Manual smoke: create list/todo/note, complete, filter, drag reorder, colors, trash
  restore, theme toggle, palette, search, due date, undo toast.
- If the agent bridge is wired: a scripted `createAgent` snapshot/act round-trip as an
  automated check.