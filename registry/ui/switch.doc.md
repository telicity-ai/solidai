Turn a setting on or off.

## Example

```tsx
import {
  Switch,
  SwitchControl,
  SwitchThumb,
  SwitchInput,
  SwitchLabel,
} from "~/components/ui/switch"
export default function Example() {
  return (
    <Switch>
      <SwitchInput />
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <SwitchLabel>Follow replies</SwitchLabel>
    </Switch>
  )
}
```

## Parts

- `Switch`
- `SwitchControl`
- `SwitchThumb`
- `SwitchInput`
- `SwitchLabel`

## Props

| Name             | Type                         | Default | Description                     |
| ---------------- | ---------------------------- | ------- | ------------------------------- |
| `checked`        | `boolean`                    | —       | Control the setting.            |
| `defaultChecked` | `boolean`                    | false   | Initial setting.                |
| `onChange`       | `(checked: boolean) => void` | —       | Receive changes.                |
| `class`          | `string`                     | —       | Merge classes on each DOM part. |

## Accessibility

Include the input and label. Space toggles the focused switch.
