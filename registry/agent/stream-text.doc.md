Markdown that renders as it arrives

## Example

```tsx
import { StreamText } from "~/components/agent/stream-text"
export default function Example() {
  return (
    <StreamText
      streaming
      text="The session refresh runs **twice per request**, so the second one"
    />
  )
}
```

## Parts

- `StreamText`

## Props

| Name        | Type      | Default  | Description                                                    |
| ----------- | --------- | -------- | -------------------------------------------------------------- |
| `text`      | `string`  | Required | Pass the full Markdown answer on every update.                 |
| `streaming` | `boolean` | false    | Show a caret after the last block.                             |
| `class`     | `string`  | —        | Merge classes on any DOM part. Native attributes pass through. |

## Accessibility

The caret is hidden from assistive technology and adds no text to a selection. Streaming sets aria-busy. Set aria-busy on the surrounding log too. Code and tables scroll horizontally. Raw HTML is dropped and links are checked.
