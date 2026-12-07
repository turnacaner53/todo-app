# Todo App

A local-first task list and note-taking app — task lists, rich text notes, a shared
trash, per-item colors, and light/dark themes, all stored in the browser
(IndexedDB). No backend.

This is a **test project**: it exists to see how well **Qwen3.8 27B** performs when
running locally as a coding model. The app itself is just the yardstick — small enough
to build in one sitting, real enough to expose whether the model can handle React state,
component structure, and styling without falling apart.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Base UI) ·
Tiptap 3 · Dexie (IndexedDB) · next-themes · lucide-react

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other scripts: `npm run build` (production build), `npm start` (serve it),
`npm run lint` (ESLint).

## What it does

**Dashboard (`/`)**
- Task lists and notes shown as cards in a responsive masonry grid
- Drag cards to reorder lists; drop either onto the trash to delete

**Task lists (`/list/[id]`)**
- Add, rename, complete, and delete tasks; drag tasks to reorder
- Rename the list, filter by all / active / done, clear completed in one click
- Per-list color (8-color palette or custom picker), tinted across cards and views

**Notes (`/note/[id]`)**
- Rich text editing with Tiptap: H1/H2 headings, bold, italic, underline,
  and font sizes from 8 to 48 pt
- Auto-save (300 ms debounce), editable title, per-note color

**Trash**
- Floating button with a live count; holds deleted lists and notes for 30 days
- Restore, permanently delete, or empty the whole trash

**Theming**
- Light / dark / system via next-themes, shadcn/ui `base-nova` style

## Storage

All data lives in IndexedDB through Dexie (`src/lib/db.ts`) — tables for lists,
notes, and their trash counterparts. A thin store built on
`useSyncExternalStore` (`src/lib/todo-store.ts`) keeps the UI in sync and queues
writes. Legacy `localStorage` data (including the original single-list format) is
migrated automatically on first run, then removed.

## Project structure

```
src/
├── app/
│   ├── page.tsx            # Dashboard: list + note cards, drag & trash
│   ├── list/[id]/page.tsx  # Task list detail view
│   ├── note/[id]/page.tsx  # Note editor
│   ├── layout.tsx          # Root layout, ThemeProvider
│   └── globals.css         # Tailwind v4 + shadcn theme tokens
├── components/
│   ├── app-shell.tsx       # Page frame (header + content)
│   ├── app-header.tsx      # New task list / new note / theme toggle
│   ├── task-list-card.tsx  # List card on the dashboard
│   ├── task-list-view.tsx  # List detail: filters, color, tasks
│   ├── todo-item.tsx       # Single task row
│   ├── note-card.tsx       # Note card on the dashboard (text preview)
│   ├── note-view.tsx       # Tiptap editor + toolbar + color picker
│   ├── theme-toggle.tsx
│   └── ui/                 # shadcn/ui primitives
└── lib/
    ├── db.ts               # Dexie schema (lists, trash, trashLists, notes, trashNotes)
    ├── todo-store.ts       # Types, state, persistence hooks
    ├── list-colors.ts      # Color palette + tint helpers
    ├── theme-provider.tsx
    ├── use-client-mounted.ts
    └── utils.ts
```
