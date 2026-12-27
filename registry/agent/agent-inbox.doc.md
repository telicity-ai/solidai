Every task, yours first

```tsx
// Example data
import { AgentInbox } from "~/components/agent/agent-inbox"
export default function Example() {
  return (
    <AgentInbox
      runs={[
        { id: "payment", title: "Payment fix", state: "waiting" },
        { id: "search", title: "Search speed", state: "running" },
        { id: "deps", title: "Dependency update", state: "done" },
      ]}
    />
  )
}
```

## Parts

AgentInbox

## Props

| Name          | Type                                       | Default                      | Description               |
| ------------- | ------------------------------------------ | ---------------------------- | ------------------------- |
| runs          | `readonly Run[]`                           | required                     | Give each run a unique id |
| countLabel    | `(count: number) => string`                | automatic                    | Request count text        |
| labels        | `Partial<Record<StepState, string>>`       | English                      | State labels              |
| class         | `string`                                   | —                            | Additional classes        |
| value         | `string`                                   | —                            | Selected run id           |
| defaultValue  | `string`                                   | —                            | Initial selection         |
| onValueChange | `(value: string) => void \| Promise<void>` | —                            | Called on activation      |
| errorLabel    | `string`                                   | Could not select. Try again. | Selection failure         |

## Accessibility

Tab reaches one row: the last one used, else the selected one. Arrow keys, Home and End move focus. Enter or Space selects the current run. While the pointer or focus is inside, new tasks join the end. The live count still includes requests from nested runs.
