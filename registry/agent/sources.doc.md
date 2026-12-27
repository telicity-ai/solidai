What the answer is based on

## Example

```tsx
import { Sources } from "~/components/agent/sources"
export default function Example() {
  return (
    <Sources
      sources={[
        {
          id: "guide",
          title: "Solid documentation",
          url: "https://docs.solidjs.com",
        },
        { id: "file", title: "Example notes", kind: "file" },
      ]}
    />
  )
}
```

## Parts

- `Sources`

## Props

| Name           | Type                        | Default              | Description                                                  |
| -------------- | --------------------------- | -------------------- | ------------------------------------------------------------ |
| `sources`      | `Source[]`                  | Required             | Provide stable ids and titles, with optional URLs and kinds. |
| `label`        | `(count: number) => string` | Source count         | Name the disclosure.                                         |
| `newTabLabel`  | `string`                    | (opens in a new tab) | Announce external navigation.                                |
| `open`         | `boolean`                   | —                    | Control expansion.                                           |
| `defaultOpen`  | `boolean`                   | false                | Initial expansion.                                           |
| `onOpenChange` | `(open: boolean) => void`   | —                    | Receive expansion changes.                                   |
| `class`        | `string`                    | —                    | Merge classes on each DOM part.                              |

## Accessibility

Enter or Space expands the list. Safe links announce a new tab. Other titles remain plain text.
