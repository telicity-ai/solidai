Work handed to another agent

```tsx
// Example data
import { Subagent } from "~/components/agent/subagent"
export default function Example() {
  return (
    <Subagent
      step={{
        id: "docs",
        kind: "subagent",
        title: "Researcher is reading docs",
        state: "running",
        steps: [
          {
            id: "access",
            kind: "tool",
            title: "Waiting for access",
            state: "waiting",
          },
        ],
      }}
    />
  )
}
```

## Parts

Subagent

## Props

| Name         | Type                                | Default         | Description                                             |
| ------------ | ----------------------------------- | --------------- | ------------------------------------------------------- |
| step         | `Step`                              | required        | Agent name and activity in the title, with nested steps |
| onOpen       | `(id: string) => void`              | —               | Called when the reader opens the row                    |
| waitingLabel | `string`                            | Waiting for you | Prefix for a waiting descendant                         |
| open         | `boolean`                           | —               | Controlled disclosure on Subagent                       |
| defaultOpen  | `boolean`                           | automatic       | Initial disclosure preference                           |
| renderStep   | `(step: Accessor<Step>) => Element` | —               | Draws nested steps. Use it to answer requests inside    |
| onOpenChange | `(open: boolean) => void`           | —               | Reader toggled details                                  |
| class        | `string`                            | —               | Additional classes                                      |

## Accessibility

The title announces a nested request even when collapsed.
