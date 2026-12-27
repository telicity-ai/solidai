import type { Step } from "@solidual/core"
import { createSignal, Show } from "solid-js"
import {
  Trace,
  TraceContent,
  TraceIcon,
  TraceItem,
  TraceLine,
  TraceStep,
  TraceTitle,
} from "~/registry/agent/trace"
import { Button } from "~/registry/ui/button"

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
