Write, attach, stop

## Example

```tsx
import { createSignal, Show } from "solid-js"
import { PromptInput } from "~/components/agent/prompt-input"
export default function Example() {
  const [queue, setQueue] = createSignal<string[]>(["Example follow-up"])
  return (
    <div class="space-y-2">
      <Show when={queue().length}>
        <p role="status" class="text-sm">
          {queue().length} queued
        </p>
      </Show>
      <PromptInput
        onSubmit={(text) => {
          setQueue((items) => [...items, text])
        }}
      />
    </div>
  )
}
```

## Parts

- `PromptInput`
- `PromptInputTextarea`
- `PromptInputActions`
- `PromptInputSubmit`

## Props

| Name             | Type                                           | Default                                      | Description                                                            |
| ---------------- | ---------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| `value`          | `string`                                       | —                                            | Control the draft. The parent must accept changes, including clearing. |
| `defaultValue`   | `string`                                       | ""                                           | Start with this uncontrolled draft.                                    |
| `onValueChange`  | `(text: string) => void`                       | —                                            | Receive edits and resets.                                              |
| `status`         | `"ready", "submitted", "streaming" or "error"` | "ready"                                      | Show Stop when running with an empty draft and an onStop handler.      |
| `onSubmit`       | `(text: string) => void or Promise<unknown>`   | Required                                     | Send or queue the draft. Reject to report a failure.                   |
| `onFormSubmit`   | `Submit handler`                               | —                                            | Call preventDefault to cancel before sending or stopping.              |
| `onSubmitError`  | `(error: unknown, text: string) => void`       | —                                            | Handle a throw or rejection.                                           |
| `onStop`         | `() => void`                                   | —                                            | Stop the current reply.                                                |
| `disabled`       | `boolean`                                      | false                                        | Block sending while allowing edits and Stop.                           |
| `disabledReason` | `string`                                       | Sending is unavailable. You can still write. | Explain why sending is blocked.                                        |
| `errorLabel`     | `string`                                       | Could not send.                              | Announce submission failures.                                          |
| `restoreLabel`   | `string`                                       | Restore                                      | Name the button that puts failed text back in the draft.               |
| `sendLabel`      | `string`                                       | Send                                         | Name the submit button.                                                |
| `stopLabel`      | `string`                                       | Stop                                         | Name the stop button.                                                  |
| `class`          | `string`                                       | —                                            | Merge classes on any DOM part. Native attributes pass through.         |

## Accessibility

Enter submits and Shift+Enter inserts a line. Composition and Escape leave the draft alone. Enter never stops the agent; use the Stop button, which ignores clicks for its first 300 ms so a double press on Send is safe. Focus returns to the field. A description explains blocked sends. A failed send restores the original text in an empty field. If a new draft exists or the parent declines restoration, the failed text stays visible with a Restore button.
