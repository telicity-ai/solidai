Read the reasoning behind a response

```tsx
// Example data
import { Reasoning } from "~/components/agent/reasoning"
export default function Example() {
  return (
    <Reasoning
      state="done"
      text="Check whether the same payment can be retried."
      startedAt={0}
      endedAt={12000}
      defaultOpen
    />
  )
}
```

## Parts

Reasoning

## Props

| Name         | Type                      | Default   | Description                        |
| ------------ | ------------------------- | --------- | ---------------------------------- |
| state        | `StepState`               | required  | Current state                      |
| text         | `string`                  | —         | Reasoning to disclose              |
| startedAt    | `number`                  | —         | Start in epoch milliseconds        |
| endedAt      | `number`                  | —         | End in epoch milliseconds          |
| label        | `string`                  | automatic | Title override                     |
| open         | `boolean`                 | —         | Controlled disclosure on Reasoning |
| defaultOpen  | `boolean`                 | automatic | Initial disclosure preference      |
| onOpenChange | `(open: boolean) => void` | —         | Reader toggled details             |
| class        | `string`                  | —         | Additional classes                 |

## Accessibility

Without text there is no toggle. Running text follows the end until you scroll up.
