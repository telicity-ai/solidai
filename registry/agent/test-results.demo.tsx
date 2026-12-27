// Example data

import { TestResults } from "~/registry/agent/test-results"
export default function Example() {
  return (
    <TestResults
      report={{
        cases: [
          {
            id: "a",
            title: "Handles duplicate events",
            state: "failed",
            error: "Expected one event, received two.",
          },
          { id: "b", title: "Claims new events", state: "passed" },
        ],
      }}
    />
  )
}
