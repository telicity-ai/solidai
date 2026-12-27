// Example data

import { createSignal } from "solid-js"
import { Queue } from "~/registry/agent/queue"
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
