Where a finished run spent its time and money.

```tsx
// Example data
import { createSignal } from "solid-js"
import { exampleSpans } from "~/components/blocks/run-inspector/data"
import { RunInspector } from "~/components/blocks/run-inspector/run-inspector"
export default function Example() {
  const [value, select] = createSignal<string>()
  const [message, setMessage] = createSignal("")
  return (
    <>
      <RunInspector
        example
        aria-label="Example run inspector"
        spans={exampleSpans}
        value={value()}
        onAction={(action) => {
          select(action.spanId)
          const step = exampleSpans
            .flatMap((s) => [s, ...(s.spans ?? [])])
            .find((s) => s.id === action.spanId)
          setMessage(
            action.type === "rerun"
              ? `Example rerun requested from ${step?.detail ?? step?.title}.`
              : "",
          )
        }}
      />
      <p role="status">{message()}</p>
    </>
  )
}
```

## Parts

RunInspector, Waterfall, Usage, ContextMeter

## Props

| Name     | Type                                                 | Default      | Description                                                                                          |
| -------- | ---------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| spans    | `InspectorSpan[]`                                    | exampleSpans | Steps with unique ids and optional error, detail and context. Pass an empty array for an empty view. |
| value    | `string`                                             | Slowest step | Selected span id. Update it on select.                                                               |
| now      | `number`                                             | Live clock   | Current time in milliseconds for running steps.                                                      |
| onAction | `(action: InspectorAction) => void \| Promise<void>` | required     | Select or rerun from a span id. Reject on failure.                                                   |
| example  | `boolean`                                            | Automatic    | Label custom example data.                                                                           |
| class    | `string`                                             | —            | Additional classes.                                                                                  |

Each step reports its own cost, excluding children. The error count includes steps marked failed, including those in collapsed branches. The initial selection uses time outside child steps. If the step disappears, selection falls back to the slowest remaining step or the first step.

## Accessibility

Use Up and Down to move, Left and Right to collapse and expand, and Enter to select. Details follow the tree in reading order. Error messages are plain text.

Set a parent height for independent scrolling. The layout follows the width of its parent.
