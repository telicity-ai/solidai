import { Reasoning } from "~/registry/agent/reasoning"
export default function Example() {
  return (
    <Reasoning
      state="done"
      text="Check whether the same payment can be retried."
      startedAt={0}
      endedAt={12000}
      defaultOpen
    />
  )
}
