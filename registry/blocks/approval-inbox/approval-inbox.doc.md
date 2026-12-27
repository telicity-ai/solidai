Every open request, with the reason beside it.

```tsx
// Example data
import { createSignal, createStore } from "solid-js"
import { ApprovalInbox } from "~/components/blocks/approval-inbox/approval-inbox"
import { createExampleRequests } from "~/components/blocks/approval-inbox/data"

export default function Example() {
  const [requests, update] = createStore(createExampleRequests())
  const [value, select] = createSignal("migration")
  return (
    <div class="h-[640px]">
      <ApprovalInbox
        example
        aria-label="Example approval inbox"
        requests={requests}
        value={value()}
        onAction={(action) => {
          if (action.type === "select") {
            select(action.requestId)
            return
          }
          update((draft) => {
            const item = draft.find((r) => r.id === action.requestId)
            if (!item) return
            item.answer = action.approved ? "approved" : "denied"
            item.state = action.approved ? "done" : "stopped"
            for (const other of draft)
              if (other.runId === item.runId && other !== item)
                other.history.push({
                  id: item.id,
                  kind: "approval",
                  state: item.state,
                  title:
                    (action.approved ? "Approved: " : "Denied: ") + item.title,
                })
          })
        }}
      />
    </div>
  )
}
```

## Parts

ApprovalInbox, AgentInbox, Approval, Diff, Trace

## Props

| Name     | Type                                             | Default         | Description                                      |
| -------- | ------------------------------------------------ | --------------- | ------------------------------------------------ |
| requests | `readonly InboxRequest[]`                        | exampleRequests | Replace the example data with your own           |
| value    | `string`                                         | First item      | Selected id                                      |
| onAction | `(action: InboxAction) => void \| Promise<void>` | required        | Update the data on success and reject on failure |
| example  | `boolean`                                        | Automatic       | Label custom sample data                         |
| class    | `string`                                         | —               | Additional classes                               |

Select and respond actions carry both requestId and runId. Use unique request ids across runs. Keep the answered request selected with its answer and state until the reader moves on.

## Accessibility

Use Up and Down to move through the list and Enter to select. Answering moves focus to the approval card. Give the parent a height for independent scrolling. The layout follows the width of its parent.
