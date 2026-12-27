Ask in a modal window.

## Example

```tsx
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "~/components/ui/dialog"
export default function Example() {
  return (
    <Dialog>
      <DialogTrigger>View details</DialogTrigger>
      <DialogContent>
        <DialogTitle>Example run</DialogTitle>
        <DialogDescription>
          Review changes in the working tree.
        </DialogDescription>
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  )
}
```

## Parts

- `Dialog`
- `DialogTrigger`
- `DialogOverlay`
- `DialogContent`
- `DialogTitle`
- `DialogDescription`
- `DialogClose`

## Props

| Name           | Type                      | Default | Description                     |
| -------------- | ------------------------- | ------- | ------------------------------- |
| `open`         | `boolean`                 | —       | Control visibility.             |
| `defaultOpen`  | `boolean`                 | false   | Initial visibility.             |
| `onOpenChange` | `(open: boolean) => void` | —       | Receive visibility changes.     |
| `class`        | `string`                  | —       | Merge classes on each DOM part. |

## Accessibility

Escape dismisses the top layer and returns focus to its trigger. Tab stays within the modal. Provide a title.
