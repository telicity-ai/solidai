A document beside the chat

```tsx
// Example data
import { Artifact } from "~/components/agent/artifact"
export default function Example() {
  return (
    <Artifact
      title="Incident report"
      versions={[
        { id: "2", label: "Version 2" },
        { id: "3", label: "Version 3" },
      ]}
    >
      {(version) => (
        <p>
          {version === "3"
            ? "Some payments went through twice. We refunded the duplicate charges."
            : "Some payments went through twice."}
        </p>
      )}
    </Artifact>
  )
}
```

## Parts

`Artifact`.

## Props

| Name            | Type                                                     | Default         | Description                                             |
| --------------- | -------------------------------------------------------- | --------------- | ------------------------------------------------------- |
| title           | `string`                                                 | required        | Accessible document name                                |
| versions        | `{ id: string; label: string }[]`                        | —               | Oldest first, with stable ids                           |
| version         | `string`                                                 | latest at first | Version to show. The owner decides when it is set       |
| onVersionChange | `(id: string) => void`                                   | —               | Receives the requested id                               |
| children        | `Element \| ((version: string \| undefined) => Element)` | required        | The document. Use a function to show the chosen version |
| actions         | `Element`                                                | —               | More toolbar controls                                   |
| onClose         | `() => void`                                             | —               | Shows Close                                             |
| class           | `string`                                                 | —               | Additional classes                                      |

## Accessibility

The document is a keyboard-scrollable region. New versions leave your reading position intact. If the current version disappears, a status announces the fallback. Escape remains available to editors.
