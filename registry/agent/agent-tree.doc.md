Who started whom

```tsx
// Example data
import { AgentTree } from "~/components/agent/agent-tree"
export default function Example() {
  return (
    <AgentTree
      run={{
        id: "lead",
        title: "Lead",
        state: "running",
        runs: [
          { id: "logs", title: "Log analyst", state: "done" },
          { id: "fix", title: "Fixer", state: "waiting" },
          { id: "test", title: "Tester", state: "running" },
        ],
      }}
    />
  )
}
```

## Parts

AgentTree

## Props

| Name          | Type                                       | Default                      | Description                                   |
| ------------- | ------------------------------------------ | ---------------------------- | --------------------------------------------- |
| run           | `Run`                                      | required                     | Root with nested runs. Use unique sibling ids |
| labels        | `Partial<Record<StepState, string>>`       | English                      | State labels                                  |
| class         | `string`                                   | —                            | Additional classes                            |
| value         | `string`                                   | —                            | Selected run id                               |
| defaultValue  | `string`                                   | —                            | Initial selection                             |
| onValueChange | `(value: string) => void \| Promise<void>` | —                            | Called on activation                          |
| errorLabel    | `string`                                   | Could not select. Try again. | Selection failure                             |

## Accessibility

A collapsed agent shows the highest priority state in its subtree. The chevron toggles children. When ids repeat across branches, a supplied id initially selects the first match.

Tab enters once. Up and Down move through visible rows. Left closes or visits the parent, Right opens or visits the first child. Home and End jump to the edges. Type a prefix to find a name or press * to expand siblings. Enter or Space activates the row. Closing a branch preserves selection.
