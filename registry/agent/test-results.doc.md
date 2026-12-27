What passed and what did not

```tsx
// Example data

import { TestResults } from "~/components/agent/test-results"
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
```

## Parts

`TestResults`. TestResult renders one case.

## Props

| Name     | Description                         |
| -------- | ----------------------------------- |
| `report` | TestReport. Totals come from cases. |
| `onOpen` | Optional callback with the case id. |

## Accessibility

Expand a failure for details or the passed group for names.
