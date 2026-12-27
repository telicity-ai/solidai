One agent, its plan and its changes.

```tsx
// Example data
import { createSignal, createStore } from "solid-js"
import { createExampleRuns } from "~/components/blocks/workspace/data"
import { Workspace } from "~/components/blocks/workspace/workspace"

export default function Example() {
  const [runs, update] = createStore(createExampleRuns())
  const [value, select] = createSignal("payment")
  return (
    <div class="h-[720px]">
      <Workspace
        example
        aria-label="Example workspace"
        runs={runs}
        value={value()}
        onAction={(action) => {
          if (action.type === "select") {
            select(action.runId)
            return
          }
          update((draft) => {
            const run = draft.find((r) => r.id === action.runId)
            if (!run) return
            switch (action.type) {
              case "respond": {
                const item = run.messages.find(
                  (m) => m.approval?.id === action.requestId,
                )?.approval
                if (!item) return
                item.answer = action.approved ? "approved" : "denied"
                item.state = action.approved ? "done" : "stopped"
                run.state = item.state
                const step = run.plan.find((s) => s.id === item.id)
                if (step) {
                  step.state = item.state
                  step.title = action.approved
                    ? "Ran the migration"
                    : "Migration denied"
                }
                break
              }
              case "file":
                run.path = action.path
                break
              case "decide": {
                const hunk = run.files
                  .find((f) => f.path === action.path)
                  ?.hunks?.find((h) => h.id === action.hunkId)
                if (hunk) hunk.decision = action.decision
                break
              }
              case "send":
                run.messages.push({
                  id: String(run.messages.length),
                  from: "user",
                  text: action.text,
                })
                run.state = "running"
                break
              case "stop":
                run.state = "stopped"
                for (const step of run.plan)
                  if (step.state === "running") {
                    step.state = "stopped"
                    step.title = "Stopped checking indexes"
                  }
            }
          })
        }}
      />
    </div>
  )
}
```

## Parts

Workspace, AgentInbox, Approval, Diff, Trace, MessageScroller, Message, StreamText, Reasoning, Tool, Subagent, PromptInput, Plan, FileTree, ContextMeter

## Props

| Name     | Type                                                 | Default     | Description                                      |
| -------- | ---------------------------------------------------- | ----------- | ------------------------------------------------ |
| runs     | `readonly WorkspaceRun[]`                            | exampleRuns | Replace the example data with your own           |
| value    | `string`                                             | First item  | Selected id                                      |
| onAction | `(action: WorkspaceAction) => void \| Promise<void>` | required    | Update the data on success and reject on failure |
| example  | `boolean`                                            | Automatic   | Label custom sample data                         |
| class    | `string`                                             | —           | Additional classes                               |

Send select, file, decide, respond, send and stop actions to the owner. Set path on the run to select a file. Changing runs clears the draft.

## Accessibility

Use Up and Down to move through the list and Enter to select. Answering moves focus to the approval card. Give the parent a height for independent scrolling. The layout follows the width of its parent.
