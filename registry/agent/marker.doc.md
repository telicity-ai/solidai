A note between turns

## Example

```tsx
import { Marker } from "~/components/agent/marker"
export default function Example() {
  return <Marker variant="separator">Conversation summarized</Marker>
}
```

## Parts

- `Marker`

## Props

| Name      | Type                     | Default | Description                                                    |
| --------- | ------------------------ | ------- | -------------------------------------------------------------- |
| `variant` | `"plain" or "separator"` | "plain" | Add a line on each side.                                       |
| `class`   | `string`                 | —       | Merge classes on any DOM part. Native attributes pass through. |

## Accessibility

Only the note is read. CSS draws the decorative lines.
