# Todo App

A simple todo app — task lists, tasks, filters, per-list colors, and light/dark themes,
all stored in `localStorage`. No backend.

This is a **test project**: it exists to see how well **Qwen3.8 27B** performs when
running locally as a coding model. The app itself is just the yardstick — small enough
to build in one sitting, real enough to expose whether the model can handle React state,
component structure, and styling without falling apart.

## Stack

Next.js 16 · React 19 · Tailwind CSS v4 · shadcn/ui · next-themes

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## What it does

- Multiple task lists shown as cards with completion progress
- Each list has its own URL (`/list/[id]`), so the browser back button works
- Add, rename, complete, and delete tasks
- Filter by all / active / done, and clear completed in one click
- Assign a color to each list (palette or custom picker)
- Drag lists between positions, or drop them in the trash (30-day soft delete, restore or empty)
- Light / dark / system theme, styled with the tweakcn "Light Green" theme
- State persists in `localStorage`
