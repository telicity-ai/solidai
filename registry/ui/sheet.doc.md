Open a panel at the edge of the screen.

## Example

```tsx
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "~/components/ui/sheet"
export default function Example() {
  return (
    <Sheet>
      <SheetTrigger>View details</SheetTrigger>
      <SheetContent>
        <SheetTitle>Example run</SheetTitle>
        <SheetDescription>Review changes in the working tree.</SheetDescription>
        <SheetClose>Close</SheetClose>
      </SheetContent>
    </Sheet>
  )
}
```

## Parts

- `Sheet`
- `SheetTrigger`
- `SheetOverlay`
- `SheetContent`
- `SheetTitle`
- `SheetDescription`
- `SheetClose`

## Props

| Name           | Type                      | Default | Description                     |
| -------------- | ------------------------- | ------- | ------------------------------- |
| `open`         | `boolean`                 | —       | Control visibility.             |
| `defaultOpen`  | `boolean`                 | false   | Initial visibility.             |
| `onOpenChange` | `(open: boolean) => void` | —       | Receive visibility changes.     |
| `class`        | `string`                  | —       | Merge classes on each DOM part. |

## Accessibility

Escape dismisses the top layer and returns focus to its trigger. Tab stays within the modal. Provide a title.
