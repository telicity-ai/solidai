Where the time went

```tsx
// Example data
import { Waterfall } from "~/components/agent/waterfall"
export default function Example() {
  return (
    <Waterfall
      now={100000}
      spans={[
        {
          id: "build",
          title: "Build",
          state: "done",
          startedAt: 0,
          endedAt: 40000,
          cost: 0.31,
          spans: [
            {
              id: "read",
              title: "Read files",
              state: "done",
              startedAt: 0,
              endedAt: 26000,
            },
            {
              id: "edit",
              title: "Edit",
              state: "done",
              startedAt: 26000,
              endedAt: 40000,
              cost: 0.18,
            },
          ],
        },
        { id: "test", title: "Run tests", state: "running", startedAt: 40000 },
      ]}
    />
  )
}
```

## Parts

Waterfall

## Props

| Name          | Type                                    | Default                      | Description                                                             |
| ------------- | --------------------------------------- | ---------------------------- | ----------------------------------------------------------------------- |
| spans         | `Span[]`                                | required                     | Nested spans with unique ids. Slowest compares time outside child spans |
| value         | `string`                                | —                            | Selected span id                                                        |
| defaultValue  | `string`                                | —                            | Initial selection                                                       |
| onValueChange | `(id: string) => void \| Promise<void>` | —                            | Select a span                                                           |
| errorLabel    | `string`                                | Could not select. Try again. | Selection failure                                                       |
| now           | `number`                                | live clock                   | Current time in milliseconds. Supply it for relative timestamps         |
| labels        | `Partial<Record<StepState, string>>`    | English                      | State labels                                                            |
| class         | `string`                                | —                            | Additional classes                                                      |

## Accessibility

Tab enters the tree once. Up and Down move between rows. Right opens a branch or enters it. Left closes it or moves to its parent. Home and End jump to the edges. Type a prefix to find a span. Enter or Space selects. Slowest inside marks the collapsed branch containing the slowest span.
