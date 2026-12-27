Mark the state of a step

```tsx
// Example data
import { StateIcon } from "~/components/agent/state-icon"
export default function Example() {
  return (
    <span class="flex items-center gap-2">
      <StateIcon state="done" />
      Read the test file
    </span>
  )
}
```

## Parts

StateIcon

## Props

| Name  | Type        | Default  | Description        |
| ----- | ----------- | -------- | ------------------ |
| state | `StepState` | required | Selects the icon   |
| class | `string`    | —        | Additional classes |

## Accessibility

Keep the state in adjacent text. The icon is hidden from screen readers.
