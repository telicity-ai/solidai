// Example data

import { createSignal } from "solid-js"
import { Autonomy } from "~/registry/agent/autonomy"
export default function Example() {
  const [value, set] = createSignal("edit")
  return (
    <Autonomy
      value={value()}
      levels={[
        { value: "ask", label: "Ask", description: "Approve every change" },
        {
          value: "edit",
          label: "Edit freely",
          description: "Commands still need approval",
        },
        {
          value: "full",
          label: "Full access",
          description: "Commands can run without approval",
          confirm: true,
        },
      ]}
      onValueChange={(v) => {
        set(v)
      }}
    />
  )
}
