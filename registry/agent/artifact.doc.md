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

| Name              | Description                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `title`           | Accessible document name.                                                                                                        |
| `versions`        | Oldest first, with stable ids and labels.                                                                                        |
| `version`         | Controlled version id. Defaults to the latest on first display.                                                                  |
| `onVersionChange` | Receives a requested id. In controlled mode update version to accept.                                                            |
| `children`        | Document content or a function of the current id (undefined without versions). Use a function to create fresh state per version. |
| `actions`         | Additional toolbar controls.                                                                                                     |
| `onClose`         | Show Close and handle its activation.                                                                                            |

## Accessibility

The document is a keyboard-scrollable region. New versions leave your reading position intact. If the current version disappears, a status announces the fallback. Escape remains available to editors.
