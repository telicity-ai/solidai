// Example data
import { createSignal } from "solid-js"
import { Ledger } from "~/registry/agent/ledger"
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
