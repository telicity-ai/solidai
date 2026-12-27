// Example data

import { createSignal, For } from "solid-js"
import { createReorder } from "~/registry/lib/reorder"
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
