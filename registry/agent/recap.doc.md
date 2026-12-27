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

| Name   | Type                                                            | Default  | Description                                                               |
| ------ | --------------------------------------------------------------- | -------- | ------------------------------------------------------------------------- |
| runs   | `Run[]`                                                         | required | Top-level runs. Requests inside nested runs count too, whatever their age |
| since  | `number`                                                        | required | Count outcomes after this time in milliseconds. Unknown end times count   |
| onOpen | `(state: "waiting" \| "failed" \| "done" \| "stopped") => void` | —        | Turns each row into a button                                              |
| label  | `(state: string, count: number) => string`                      | English  | Replacement text                                                          |
| class  | `string`                                                        | —        | Additional classes                                                        |

## Accessibility

Each count has a text label. Rows become buttons only when an action is available.
