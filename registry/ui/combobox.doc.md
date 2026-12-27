Filter options as you type.

## Example

```tsx
import { ChevronDown } from "lucide"
import {
  Combobox,
  ComboboxTrigger,
  ComboboxControl,
  ComboboxInput,
  ComboboxContent,
  ComboboxListbox,
  ComboboxItem,
  ComboboxItemLabel,
} from "~/components/ui/combobox"
import { Icon } from "~/components/ui/icon"
export default function Example() {
  return (
    <Combobox<string>
      options={["README.md", "index.ts"]}
      placeholder="Choose a file"
      itemComponent={(o) => (
        <ComboboxItem item={o.item}>
          <ComboboxItemLabel>{o.item.rawValue}</ComboboxItemLabel>
        </ComboboxItem>
      )}
    >
      <ComboboxControl<string>>
        <ComboboxInput aria-label="Example file" />
        <ComboboxTrigger aria-label="Show files">
          <Icon icon={ChevronDown} />
        </ComboboxTrigger>
      </ComboboxControl>
      <ComboboxContent>
        <ComboboxListbox />
      </ComboboxContent>
    </Combobox>
  )
}
```

## Parts

- `Combobox`
- `ComboboxTrigger`
- `ComboboxControl`
- `ComboboxInput`
- `ComboboxContent`
- `ComboboxListbox`
- `ComboboxItem`
- `ComboboxItemLabel`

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
