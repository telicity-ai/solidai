// Example data
import { createSignal, createStore } from "solid-js"
import { ApprovalInbox } from "~/registry/blocks/approval-inbox/approval-inbox"
import { createExampleRequests } from "~/registry/blocks/approval-inbox/data"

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
