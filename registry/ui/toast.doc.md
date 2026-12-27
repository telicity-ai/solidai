Announce a temporary update.

## Example

```tsx
import { Button } from "~/components/ui/button"
import {
  toast,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastClose,
} from "~/components/ui/toast"
export default function Example() {
  return (
    <>
      <Button
        variant="outline"
        onClick={() =>
          toast.show((t) => (
            <Toast toastId={t.toastId}>
              <ToastTitle>Example saved</ToastTitle>
              <ToastClose>Dismiss</ToastClose>
            </Toast>
          ))
        }
      >
        Show notification
      </Button>
      <ToastProvider>
        <ToastViewport />
      </ToastProvider>
    </>
  )
}
```

## Parts

- `toast`
- `ToastProvider`
- `ToastViewport`
- `Toast`
- `ToastTitle`
- `ToastDescription`
- `ToastClose`

## Props

| Name         | Type              | Default  | Description                                           |
| ------------ | ----------------- | -------- | ----------------------------------------------------- |
| `toastId`    | `number`          | Required | Pass the id supplied by toast.show.                   |
| `duration`   | `number`          | 5000     | Dismiss after this many milliseconds.                 |
| `priority`   | `"low" or "high"` | low      | Announce politely or interrupt for an urgent message. |
| `persistent` | `boolean`         | false    | Require dismissal.                                    |
| `class`      | `string`          | —        | Merge classes on each DOM part.                       |

## Accessibility

Mount one provider. Alt+T focuses notifications. Hover and focus pause the timer. Escape dismisses a focused toast. The live region announces updates.
