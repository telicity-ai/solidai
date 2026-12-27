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

| Name      | Description                                                         |
| --------- | ------------------------------------------------------------------- |
| `entries` | Changes in display order. Use a stable, unique id per change.       |
| `onUndo`  | Undo by id. Update undo in the parent. Reject to offer a retry.     |
| `labels`  | Override available, running, done, impossible, error or empty text. |

## Accessibility

Each Undo button names the change. Focus stays on its row while pending. Errors are announced independently.
