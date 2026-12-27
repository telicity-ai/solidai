Pick, drop or paste files

## Example

```tsx
import { createSignal } from "solid-js"
import { PromptInputAttach } from "~/components/agent/prompt-input-attach"
export default function Example() {
  const [names, set] = createSignal("")
  return (
    <form class="flex flex-wrap items-center gap-2">
      <PromptInputAttach
        onFiles={(files) => {
          set(files.map((f) => f.name).join(", "))
        }}
      />
      <textarea
        aria-label="Example prompt"
        placeholder="Paste a file"
        class="min-w-0 flex-1"
      />
      <output class="wrap-anywhere">{names()}</output>
    </form>
  )
}
```

## Parts

- `PromptInputAttach`

## Props

| Name         | Type                                       | Default                 | Description                                                   |
| ------------ | ------------------------------------------ | ----------------------- | ------------------------------------------------------------- |
| `onFiles`    | `(files: File[]) => void or Promise<void>` | Required                | Validate and upload files in your app. Reject to allow retry. |
| `accept`     | `string`                                   | —                       | Hint to the native picker only.                               |
| `disabled`   | `boolean`                                  | false                   | Block all file actions.                                       |
| `label`      | `string`                                   | Attach files            | Name the picker.                                              |
| `errorLabel` | `string`                                   | Could not attach files. | Announce failure.                                             |
| `retryLabel` | `string`                                   | Retry                   | Resubmit the batch.                                           |
| `class`      | `string`                                   | —                       | Merge classes on each DOM part.                               |

## Accessibility

The button opens the native file picker. Place one picker in PromptInputActions inside PromptInput to accept drops and pastes anywhere in the form. Text pastes stay native, including text copied from Word or Excel. Batches can overlap, and Retry sends every file that failed. Install prompt-input separately.
