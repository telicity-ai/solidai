A point you can go back to

```tsx
// Example data

import { Checkpoint } from "~/components/agent/checkpoint"
export default function Example() {
  return (
    <Checkpoint
      checkpoint={{ id: "tests", title: "Tests passing", at: 0 }}
      onRestore={() => {}}
    />
  )
}
```

## Parts

`Checkpoint`.

## Props

| Name         | Description                                       |
| ------------ | ------------------------------------------------- |
| `checkpoint` | Checkpoint with a stable id.                      |
| `onRestore`  | Restore by id. Reject the promise to allow retry. |

## Accessibility

Restore focuses Cancel. The button says Restored for two seconds, then the point can be restored again. Escape dismisses only the confirmation.
