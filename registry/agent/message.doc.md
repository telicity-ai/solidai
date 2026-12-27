One turn from either side

## Example

```tsx
import { createSignal } from "solid-js"
import {
  Message,
  MessageActions,
  MessageContent,
} from "~/components/agent/message"
export default function Example() {
  const [detail, set] = createSignal(false)
  return (
    <div class="space-y-3">
      <Message from="user">
        <MessageContent class="shadow-control">
          Fix the login error
        </MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          The session cookie expired too early. I fixed it.
          {detail() ? " The example now uses the session lifetime." : ""}
        </MessageContent>
        <MessageActions>
          <button
            type="button"
            class="min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-expanded={detail() ? "true" : "false"}
            onClick={() => set(!detail())}
          >
            {detail() ? "Hide details" : "Show details"}
          </button>
        </MessageActions>
      </Message>
    </div>
  )
}
```

## Parts

- `Message`
- `MessageContent`
- `MessageActions`

## Props

| Name          | Type                    | Default                | Description                                                    |
| ------------- | ----------------------- | ---------------------- | -------------------------------------------------------------- |
| `from`        | `"user" or "assistant"` | Required               | Align the turn and name its sender.                            |
| `senderLabel` | `string`                | You said or Agent said | Override the spoken sender.                                    |
| `class`       | `string`                | —                      | Merge classes on any DOM part. Native attributes pass through. |

## Accessibility

The sender is announced before the content. Actions stay in the tab order and reserve their height. Focus or hover reveals them. Touch users always see them.
