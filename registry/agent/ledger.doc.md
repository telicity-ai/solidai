What it changed, with undo

```tsx
// Example data
import { createSignal } from "solid-js"
import { Ledger } from "~/components/agent/ledger"
export default function Example() {
  const [undone, setUndone] = createSignal(false)
  return (
    <Ledger
      entries={[
        {
          id: "issues",
          title: "Closed 3 issues",
          at: 0,
          undo: undone() ? "done" : "available",
        },
        { id: "post", title: "Posted to Slack", at: 1, undo: "impossible" },
      ]}
      onUndo={() => {
        setUndone(true)
      }}
    />
  )
}
```

## Parts

`Ledger`, `LedgerRow`.

## Props

| Name    | Type                                                                                                | Default  | Description                                                          |
| ------- | --------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------- |
| entries | `LedgerEntry[]`                                                                                     | required | Changes in display order. Give each a unique id                      |
| onUndo  | `(id: string) => void \| Promise<void>`                                                             | required | Undo by id, then change `undo` on the entry. Reject to offer a retry |
| labels  | `Partial<Record<"available" \| "running" \| "done" \| "impossible" \| "error" \| "empty", string>>` | English  | Replacement text                                                     |
| class   | `string`                                                                                            | —        | Additional classes                                                   |

## Accessibility

Each Undo button names the change. Focus stays on its row while pending. Errors are announced independently.
