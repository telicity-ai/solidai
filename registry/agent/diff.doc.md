Changed lines to accept or reject

```tsx
// Example data

import { createSignal } from "solid-js"
import { Diff } from "~/components/agent/diff"
export default function Example() {
  const [decision, set] = createSignal<"accepted" | "rejected">()
  return (
    <Diff
      file={{
        path: "claim.ts",
        status: "modified",
        added: 1,
        removed: 1,
        hunks: [
          {
            id: "1",
            decision: decision(),
            lines: [
              { type: "context", text: "const id = event.id" },
              { type: "removed", text: "if (seen.has(id)) return" },
              { type: "added", text: "await claim(id)" },
            ],
          },
        ],
      }}
      onDecide={(_, value) => {
        set(value)
      }}
    />
  )
}
```

## Parts

`Diff`. DiffSection renders a hunk.

## Props

| Name       | Description                                                                  |
| ---------- | ---------------------------------------------------------------------------- |
| `file`     | FileChange. Set each hunk decision in the owner.                             |
| `onDecide` | Optional callback with hunk id and accepted, rejected or undefined for Undo. |

## Accessibility

Focus a code region to scroll. Signs announce the line type and stay out of copied code. Files over 500 lines start collapsed.
