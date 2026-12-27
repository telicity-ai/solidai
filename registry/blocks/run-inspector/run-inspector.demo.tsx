// Example data
import { createSignal } from "solid-js"
import { exampleSpans } from "~/registry/blocks/run-inspector/data"
import { RunInspector } from "~/registry/blocks/run-inspector/run-inspector"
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
