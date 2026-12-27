Files sent with a message

## Example

```tsx
import { createSignal } from "solid-js"
import { Attachment } from "~/components/agent/attachment"
export default function Example() {
  const [ready, set] = createSignal(false)
  return (
    <Attachment
      attachment={{
        id: "file",
        name: "example-report.pdf",
        size: 2048,
        state: ready() ? "ready" : "failed",
        error: "Connection lost",
      }}
      onRetry={() => {
        set(true)
      }}
    />
  )
}
```

## Parts

- `Attachment`

## Props

| Name         | Type                                    | Default  | Description                                                             |
| ------------ | --------------------------------------- | -------- | ----------------------------------------------------------------------- |
| `attachment` | `Attachment`                            | Required | Supply name, byte size, state, optional progress from 0 to 1 and error. |
| `file`       | `File`                                  | —        | Preview a local image and release its URL on replacement or disposal.   |
| `onRemove`   | `(id: string) => void or Promise<void>` | —        | Request removal.                                                        |
| `onRetry`    | `(id: string) => void or Promise<void>` | —        | Retry a failed upload.                                                  |
| `labels`     | `Partial<Record<string, string>>`       | English  | Override ready, uploading, failed, retry, remove and error.             |
| `class`      | `string`                                | —        | Merge classes on each DOM part.                                         |

## Accessibility

The full name remains available when clipped. Status updates announce progress and errors. Retry and Remove are separate buttons.
