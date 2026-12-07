<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI SDK rules

- Before writing any UI SDK code, read `node_modules/@ui-sdk/react/docs/llms.txt`, then
  only the component pages the task needs. For custom primitives, search
  `node_modules/@ui-sdk/react/docs/core.md` by heading and read `rendering.md` next to it.
- `docs/ui-sdk-mapping.md` records which shipped component (or custom primitive) each UI
  need uses. Keep it updated when a task deviates.

## No shadcn/ui in this repo

- No shadcn/ui components, no `@base-ui/react`, no `shadcn` package. UI layer is UI SDK
  (`@ui-sdk/react` + `@ui-sdk/core`) styled with Tailwind v4.

## Agent bridge

- Dev builds expose the UI SDK agent bridge as `window.uiAgent` (`createAgent` from
  `@ui-sdk/react/agent`); see `node_modules/@ui-sdk/react/docs/agents.md`.
