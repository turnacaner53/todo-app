import {
  createReorder,
  createRovingFocus,
  definePrimitive,
  type ReorderDraft,
} from "@ui-sdk/core"

type SortableListOptions = {
  value: string[]
  onOrderChange?: (ids: string[]) => void
}

type SortableListState = {
  value: string[]
  focused: string | null
  moving: ReorderDraft | null
}

export const sortableList = definePrimitive({
  name: "sortable-list",
  options: { value: "value", onOrderChange: "callback" },
  state: (options: SortableListOptions): SortableListState => ({
    value: options.value,
    focused: null,
    moving: null,
  }),
  api: (context) => {
    const roving = createRovingFocus(context, {
      slot: "item",
      key: "focused",
    })
    const reorder = createReorder(context, {
      slot: "item",
      key: "value",
      draft: "moving",
      set: (value) => {
        context.options().onOrderChange?.(value)
        return true
      },
    })
    context.onOptions((options) => {
      context.store.set({ value: options.value })
    })
    return { roving, reorder }
  },
  slots: (slot) => ({
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    root: slot<{}, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
      attrs: () => ({
        role: "listbox",
        "aria-roledescription": "sortable list",
      }),
    }),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "option",
        "aria-roledescription": "sortable item",
        "aria-selected": String(part.api.reorder.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        style: "touch-action:none;user-select:none",
      }),
      on: {
        keydown: (event, { el, api, key }) =>
          api.reorder.keydown(event, key) || api.roving.keydown(event, el!),
        pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.reorder.bind(el, part),
        ]
        return () => cleanups.forEach((cleanup) => cleanup())
      },
    }),
  }),
})