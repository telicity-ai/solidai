Messages waiting their turn

```tsx
// Example data

import { createSignal } from "solid-js"
import { Queue } from "~/components/agent/queue"
export default function Example() {
  const [items, set] = createSignal([
    { id: "1", text: "Mention it in the README" },
    { id: "2", text: "Add a changelog entry" },
  ])
  return (
    <Queue
      items={items()}
      onReorder={(v) => {
        set(v)
      }}
      onRemove={(id) => {
        set(items().filter((x) => x.id !== id))
      }}
      onEdit={(id, text) => {
        set(items().map((x) => (x.id === id ? { id, text } : x)))
      }}
    />
  )
}
```

## Parts

`Queue`.

## Props

| Name        | Description                         |
| ----------- | ----------------------------------- |
| `items`     | Controlled QueueItem[].             |
| `onReorder` | Store the new QueueItem[].          |
| `onRemove`  | Remove by id after confirmation.    |
| `onEdit`    | Optional callback with id and text. |
| `onSendNow` | Optional callback with id.          |

## Accessibility

Drag the handle or press Space, arrow keys and Space. Escape cancels a move or removal.
