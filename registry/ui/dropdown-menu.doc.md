Choose an action from a menu.

## Example

```tsx
import { createSignal } from "solid-js"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "~/components/ui/dropdown-menu"
export default function Example() {
  const [action, set] = createSignal("")
  return (
    <div class="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => set("Copied")}>
            Copy
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => set("Saved")}>
            Save
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="status">{action()}</span>
    </div>
  )
}
```

## Parts

- `DropdownMenu`
- `DropdownMenuTrigger`
- `DropdownMenuContent`
- `DropdownMenuItem`
- `DropdownMenuItemLabel`
- `DropdownMenuItemDescription`
- `DropdownMenuSeparator`

## Props

| Name           | Type                      | Default | Description                     |
| -------------- | ------------------------- | ------- | ------------------------------- |
| `open`         | `boolean`                 | —       | Control visibility.             |
| `defaultOpen`  | `boolean`                 | false   | Initial visibility.             |
| `onOpenChange` | `(open: boolean) => void` | —       | Receive visibility changes.     |
| `class`        | `string`                  | —       | Merge classes on each DOM part. |

## Accessibility

Escape dismisses the top layer and returns focus to its trigger. Use a descriptive trigger.
