Move items with a handle.

```tsx
// Example data

import { createSignal, For } from "solid-js"
import { createReorder } from "~/lib/reorder"
export default function Example() {
  const [items, set] = createSignal([{ id: "Read" }, { id: "Write" }])
  const sort = createReorder(items, (list) => {
    set(list)
  })
  return (
    <div data-reorder-list="">
      <For each={items()} keyed={(x) => x.id}>
        {(x, i) => (
          <div {...sort.row(x().id, i())}>
            <button
              type="button"
              class="touch-none p-2"
              onPointerDown={(e) => sort.pointer(e, x().id)}
              onKeyDown={(e) => sort.key(e, x().id)}
            >
              Move {x().id}
            </button>
          </div>
        )}
      </For>
      <span role="status">{sort.message()}</span>
    </div>
  )
}
```

## Parts

`createReorder` handles movement. Spread `row(id, index)` on each row so it slides to its new place while lifted. `createListEditor` manages the shared draft and restores handle focus.

## Props

| Name     | Description                           |
| -------- | ------------------------------------- |
| `items`  | Accessor for items with unique ids.   |
| `change` | Receives the reordered array on drop. |

## Accessibility

Apply touch-none only to the handle. Announce message() in a status region. Space lifts or drops, arrows move, Escape cancels.
