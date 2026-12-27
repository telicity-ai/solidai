The line every step is built on

```tsx
// Example data
import {
  Trace,
  TraceStep,
  TraceItem,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceContent,
} from "~/components/agent/trace"
import type { Step } from "@solidual/core"
import { Show, createSignal } from "solid-js"
import { Button } from "~/components/ui/button"

export default function Example() {
  const [approved, setApproved] = createSignal(false)
  const steps = (): Step[] => [
    { id: "read", kind: "tool", state: "done", title: "Read the test file" },
    {
      id: "run",
      kind: "terminal",
      state: approved() ? "running" : "waiting",
      title: approved()
        ? "Running tests"
        : "Waiting for permission to run tests",
    },
  ]
  return (
    <Trace
      steps={steps()}
      renderStep={(step) => (
        <Show
          when={step().state === "waiting"}
          fallback={<TraceStep step={step()} />}
        >
          <TraceItem state={step().state}>
            <TraceLine state={step().state}>
              <TraceIcon />
              <TraceTitle>{step().title}</TraceTitle>
            </TraceLine>
            <TraceContent>
              <Button onClick={() => setApproved(true)}>Approve</Button>
            </TraceContent>
          </TraceItem>
        </Show>
      )}
    />
  )
}
```

## Parts

Trace, TraceStep, TraceItem, TraceTrigger, TraceLine, TraceIcon, TraceTitle, TraceDetail, TraceContent, TraceHeader

## Props

| Name         | Type                                | Default   | Description                                      |
| ------------ | ----------------------------------- | --------- | ------------------------------------------------ |
| steps        | `readonly Step[]`                   | —         | Rows keyed by unique ID                          |
| children     | `Element`                           | —         | Replaces steps                                   |
| renderStep   | `(step: Accessor<Step>) => Element` | TraceStep | Called once per ID. Read the accessor inside JSX |
| state        | `StepState`                         | done      | TraceItem or TraceLine state                     |
| detail       | `Element`                           | —         | TraceHeader suffix                               |
| expandable   | `boolean`                           | required  | TraceHeader shows a button when true             |
| open         | `boolean`                           | —         | Controlled disclosure on TraceItem               |
| defaultOpen  | `boolean`                           | automatic | Initial disclosure preference                    |
| onOpenChange | `(open: boolean) => void`           | —         | Reader toggled details                           |
| class        | `string`                            | —         | Additional classes                               |

## Accessibility

Use a title that describes the state. Enter or Space toggles details. Failed and waiting rows open until the reader takes control.
