// Example data

import { createSignal } from "solid-js"
import { PlanReview } from "~/registry/agent/plan-review"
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
