The steps, and how far along

```tsx
// Example data

import { Plan } from "~/components/agent/plan"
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
```

## Parts

`Plan`. Trace renders the steps.

## Props

| Name    | Description                                       |
| ------- | ------------------------------------------------- |
| `steps` | Step[] in execution order; only done steps count. |
| `label` | Optional heading.                                 |

## Accessibility

Progress is announced without hiding finished steps.
