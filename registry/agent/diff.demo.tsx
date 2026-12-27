// Example data

import { createSignal } from "solid-js"
import { Diff } from "~/registry/agent/diff"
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
