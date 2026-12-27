What happened while you were away

```tsx
// Example data
import type { Run } from "@solidual/core"
import { Recap } from "~/components/agent/recap"
export default function Example() {
  const runs: Run[] = [
    "waiting",
    "waiting",
    "failed",
    "done",
    "done",
    "done",
    "done",
    "done",
    "done",
  ].map((state, id) => ({
    id: String(id),
    title: "Example run",
    state: state as Run["state"],
  }))
  return <Recap since={0} runs={runs} />
}
```

## Parts

`Recap`.

## Props

| Name     | Description                                                              |
| -------- | ------------------------------------------------------------------------ |
| `runs`   | Top-level runs. Waiting requests include nested runs, regardless of age. |
| `since`  | Count outcomes after this timestamp, including unknown end times.        |
| `onOpen` | Optional filter action for waiting, failed, done or stopped.             |
| `label`  | Override the summary for a state and count.                              |

## Accessibility

Each count has a text label. Rows become buttons only when an action is available.
