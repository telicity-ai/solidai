Choose from a list.

## Example

```tsx
import { ChevronDown } from "lucide"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectItem,
  SelectItemLabel,
} from "~/components/ui/select"
import { Icon } from "~/components/ui/icon"
export default function Example() {
  return (
    <Select<string>
      options={["README.md", "index.ts"]}
      placeholder="Choose a file"
      itemComponent={(o) => (
        <SelectItem item={o.item}>
          <SelectItemLabel>{o.item.rawValue}</SelectItemLabel>
        </SelectItem>
      )}
    >
      <SelectTrigger aria-label="Example file">
        <SelectValue<string>>{(s) => s.selectedOption()}</SelectValue>
        <Icon icon={ChevronDown} />
      </SelectTrigger>
      <SelectContent>
        <SelectListbox />
      </SelectContent>
    </Select>
  )
}
```

## Parts

- `Select`
- `SelectTrigger`
- `SelectValue`
- `SelectContent`
- `SelectListbox`
- `SelectItem`
- `SelectItemLabel`

## Props

| Name            | Type                         | Default  | Description                     |
| --------------- | ---------------------------- | -------- | ------------------------------- |
| `options`       | `T[]`                        | Required | Available choices.              |
| `value`         | `T`                          | —        | Controlled selection.           |
| `defaultValue`  | `T`                          | —        | Initial selection.              |
| `onChange`      | `(value: T or null) => void` | —        | Receive changes.                |
| `itemComponent` | `Component`                  | —        | Render each choice.             |
| `class`         | `string`                     | —        | Merge classes on each DOM part. |

## Accessibility

Label the trigger or input. Use arrows to navigate, Enter to choose and Escape to close.
