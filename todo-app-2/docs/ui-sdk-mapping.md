# UI SDK mapping

Source of truth: `node_modules/@ui-sdk/react/docs/` (llms.txt index; read each component
page before using it). Versions: `@ui-sdk/react` + `@ui-sdk/core` 0.1.0-beta (see
package.json). Components are unstyled; style with Tailwind via `data-slot`/state
attributes (`data-open`, `data-pressed`, `data-highlighted`, ...).

Global setup (already in `src/app/globals.css`):

```css
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "@ui-sdk/core/web.css" layer(components);
@import "tw-animate-css";
```

Import per component entry (no root import): `@ui-sdk/react/<name>`.

| UI need | Choice | Entry / source |
| --- | --- | --- |
| Command palette (Cmd+K) | shipped `Command` (CommandData, `shortcut` fields) | `@ui-sdk/react/command` |
| Global search dropdown | plain positioned div + buttons (navigate on activate) | app code |
| Filters (all/active/done) | `Tabs` | `@ui-sdk/react/tabs` |
| Task complete toggle | `Checkbox` (checked/onCheckedChange) | `@ui-sdk/react/checkbox` |
| Inline title edit (todo/list/note) | state swap: button → input, Enter/Esc/blur commit (createInlineEdit behavior not adopted) | app code |
| Priority / row actions menu | `Menu` with MenuData (values + shortcuts) | `@ui-sdk/react/menu` |
| Due date | `DatePicker` | `@ui-sdk/react/date-picker` |
| Font size (notes toolbar) | `Select` (items array) | `@ui-sdk/react/select` |
| Toolbar bold/italic/underline/etc. | `Toggle` (pressed state) | `@ui-sdk/react/toggle` |
| Color picker | `Popover` + swatch buttons (custom content) | `@ui-sdk/react/popover` |
| Confirm (empty trash) | `AlertDialog` `createConfirm()` | `@ui-sdk/react/alert-dialog` |
| Undo toast | `toast()` + `ToastRegion` mounted once in shell | `@ui-sdk/react/toast` |
| Help dialog | `Dialog` | `@ui-sdk/react/dialog` |
| Progress bar | `Progress` | `@ui-sdk/react/progress` |
| Drag reorder (sidebar lists/notes, tasks) | custom primitive over `createReorder` behavior | `@ui-sdk/core` |
| Tooltips (toolbar icons) | `Tooltip` | `@ui-sdk/react/tooltip` |
| Sidebar scroll | plain `overflow-y-auto` (ScrollArea unused; native scrollbar enough for now) | app code |
| Keyboard shortcuts (N, /, ?, Esc) | `shortcuts` hook | `docs/hooks/shortcuts.md` |
| Theme toggle | `Toggle`/`Button` + next-themes `useTheme` | app code |
| Inputs (add task, search, titles) | plain `<input>` styled with Tailwind (native form semantics; UI SDK Input unused) | app code |
| Separators | `Separator` | `@ui-sdk/react/separator` |

Notes:
- Menu/Select/Combobox/DatePicker content keeps browser popover chrome — `web.css`
  (components layer) supplies border/padding/background; utilities still win.
- Popups render in the browser top layer; keep them outside clickable cards/links.
- `toast()` works from event handlers; mount `<OverlayHost />` once near app root.
- Agent bridge: `docs/agents.md` (createAgent / WebMCP) — see README note (Task 8).