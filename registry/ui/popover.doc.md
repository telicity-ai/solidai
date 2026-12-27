Show details beside a control.

## Example

```tsx
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverDescription,
  PopoverClose,
} from "~/components/ui/popover"
export default function Example() {
  return (
    <Popover>
      <PopoverTrigger>View details</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Example run</PopoverTitle>
        <PopoverDescription>
          Review changes in the working tree.
        </PopoverDescription>
        <PopoverClose>Close</PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
```

## Parts

- `Popover`
- `PopoverTrigger`
- `PopoverContent`
- `PopoverTitle`
- `PopoverDescription`
- `PopoverClose`

## Props

| Name           | Type                      | Default | Description                     |
| -------------- | ------------------------- | ------- | ------------------------------- |
| `open`         | `boolean`                 | —       | Control visibility.             |
| `defaultOpen`  | `boolean`                 | false   | Initial visibility.             |
| `onOpenChange` | `(open: boolean) => void` | —       | Receive visibility changes.     |
| `class`        | `string`                  | —       | Merge classes on each DOM part. |

## Accessibility

Escape dismisses the top layer and returns focus to its trigger. Use a descriptive trigger.
