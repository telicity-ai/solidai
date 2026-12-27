import { createSignal } from "solid-js"
import { ModelSelector } from "~/registry/agent/model-selector"
export default function Example() {
  const [model, setModel] = createSignal("small")
  const [effort, setEffort] = createSignal("medium")
  return (
    <ModelSelector
      models={[
        { id: "small", name: "Example small", hint: "Fastest" },
        { id: "large", name: "Example large", hint: "Slower" },
      ]}
      value={model()}
      onValueChange={(id) => {
        setModel(id)
      }}
      effort={effort()}
      onEffortChange={(id) => {
        setEffort(id)
      }}
    />
  )
}
