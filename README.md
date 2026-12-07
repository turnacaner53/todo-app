# todo-app

Two local-first task/note apps, side by side:

- [`todo-app/`](./todo-app) — the original: masonry dashboard, shadcn/ui (Base UI) components.
- [`todo-app-2/`](./todo-app-2) — the rebuild: sidebar workspace design, UI SDK
  (`@ui-sdk/react` + `@ui-sdk/core`) instead of shadcn/ui, plus command palette,
  global search, due dates, priority, progress, undo toasts and keyboard
  shortcuts. Same feature set otherwise; each app stores its data in its own
  IndexedDB database (`todo-app` / `todo-app-2`), so they never collide.

Each folder is an independent Next.js 16 app — `cd` into it, `npm install`,
`npm run dev` (port 3000 / 3001).