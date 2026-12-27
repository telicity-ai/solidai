Edit the plan before it starts

```tsx
// Example data

import { createSignal } from "solid-js"
import { PlanReview } from "~/components/agent/plan-review"
export default function Example() {
  const [steps, set] = createSignal<import("@solidual/core").Step[]>(
    ["Change the schema", "Update the API", "Connect the page"].map(
      (title, i) => ({ title, id: String(i), kind: "tool", state: "queued" }),
    ),
  )
  return (
    <PlanReview
      steps={steps()}
      onChange={(v) => {
        set(v)
      }}
      onStart={() => {}}
    />
  )
}
```

## Parts

`PlanReview`. Plan replaces the editor after Start.

## Props

| Name       | Description                                        |
| ---------- | -------------------------------------------------- |
| `steps`    | Controlled Step[] with stable ids.                 |
| `onChange` | Store the updated Step[] including new ids.        |
| `onStart`  | Starts the reviewed plan on success.               |
| `onReject` | Optional rejection action.                         |
| `id`       | A new id opens a new review after Start or Reject. |

## Accessibility

Space lifts and drops. Arrows move and Escape cancels. Rows slide to show where the step will land. Undo returns focus to the restored step.
