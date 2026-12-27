Read terminal text in chunks

```tsx
// Example data
import { parseAnsi } from "~/lib/ansi"
export default function Example() {
  return (
    <pre>
      {parseAnsi("Example")
        .tail.map((run) => run.text)
        .join("")}
    </pre>
  )
}
```

## Parts

parseAnsi

## Props

| Name     | Type     | Default  | Description                 |
| -------- | -------- | -------- | --------------------------- |
| chunk    | `string` | required | New output only             |
| previous | `Output` | —        | Result of the previous call |
| limit    | `number` | 1000     | Maximum visible lines       |

## Accessibility

Render each run as text. Preserve meaning independently of ANSI colors.
