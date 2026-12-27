Search and choose a command.

## Example

```tsx
import { createSignal } from "solid-js"
import { Command } from "~/components/ui/command"
export default function Example() {
  const [value, set] = createSignal("")
  return (
    <Command
      options={[
        { id: "open", name: "Open example" },
        { id: "save", name: "Save example" },
      ]}
      value={value()}
      onSelect={set}
    />
  )
}
```

## Parts

- `Command`
- `CommandInput`
- `CommandList`
- `CommandItem`
- `CommandEmpty`

## Props

| Name          | Type                   | Default    | Description                                       |
| ------------- | ---------------------- | ---------- | ------------------------------------------------- |
| `options`     | `CommandOption[]`      | Required   | Supply id, name, optional hint and disabled flag. |
| `onSelect`    | `(id: string) => void` | Required   | Run an action.                                    |
| `value`       | `string`               | —          | Mark a selected id.                               |
| `placeholder` | `string`               | Search     | Label the search field.                           |
| `emptyLabel`  | `string`               | No results | Explain an empty list.                            |
| `class`       | `string`               | —          | Merge classes on each DOM part.                   |

## Accessibility

Arrow keys move from search to results. Enter in search chooses the first enabled match. Tab or Shift+Tab returns to other controls.
