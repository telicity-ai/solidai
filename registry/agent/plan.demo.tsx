// Example data

import { Plan } from "~/registry/agent/plan"
export default function Example() {
  return (
    <Plan
      steps={[
        {
          id: "read",
          kind: "tool" as const,
          title: "Read the schema",
          state: "done" as const,
        },
        {
          id: "test",
          kind: "terminal" as const,
          title: "Running tests",
          state: "running" as const,
        },
      ]}
    />
  )
}
