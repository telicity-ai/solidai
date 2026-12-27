Asks before it acts

```tsx
// Example data
import type { StepState } from "@solidual/core"
import { createSignal } from "solid-js"
import {
  Approval,
  ApprovalNote,
  ApprovalPreview,
  ApprovalTitle,
} from "~/components/agent/approval"
export default function Example() {
  const [state, set] = createSignal<StepState>("waiting")
  return (
    <Approval
      state={state()}
      request={{
        id: "example",
        answer:
          state() === "stopped"
            ? "denied"
            : state() === "waiting"
              ? undefined
              : "approved",
      }}
      labels={{ denied: "You denied the migration", done: "Ran the migration" }}
      onRespond={(ok) => {
        set(ok ? "done" : "stopped")
      }}
      onAskAgain={() => set("waiting")}
    >
      <ApprovalTitle>Run the migration on staging?</ApprovalTitle>
      <ApprovalPreview>pnpm db:migrate --env staging</ApprovalPreview>
      <ApprovalNote>Adds 1 table</ApprovalNote>
    </Approval>
  )
}
```

**Enforce approval on the server.** Check who may answer, bind the request to the exact operation and accept it only once. Verify the decision before running the tool.

## AI SDK

```tsx
import type { Chat } from "@solidual/ai-sdk"
import type { Step } from "@solidual/core"
import {
  Approval,
  ApprovalTitle,
  ApprovalPreview,
} from "~/components/agent/approval"

export function Command(props: { chat: Chat; step: Step; command: string }) {
  return (
    <Approval
      state={props.step.state}
      request={props.step.request}
      onRespond={(ok) => {
        const step = props.step
        if (!step.request || !props.chat.respond(step.request.id, ok)) {
          throw Error("Request unavailable")
        }
      }}
    >
      <ApprovalTitle>Run this command?</ApprovalTitle>
      <ApprovalPreview>{props.command}</ApprovalPreview>
    </Approval>
  )
}
```

## TanStack AI

```tsx
import type { Chat } from "@solidual/tanstack-ai"
import type { Step } from "@solidual/core"
import {
  Approval,
  ApprovalPreview,
  ApprovalTitle,
} from "~/components/agent/approval"

export function Command(props: { chat: Chat; step: Step; command: string }) {
  return (
    <Approval
      state={props.step.state}
      request={props.step.request}
      onRespond={(ok) => {
        const step = props.step
        if (!step.request || !props.chat.respond(step.request.id, ok)) {
          throw Error("Request unavailable")
        }
      }}
    >
      <ApprovalTitle>Run this command?</ApprovalTitle>
      <ApprovalPreview>{props.command}</ApprovalPreview>
    </Approval>
  )
}
```

Both adapters return whether they accepted the answer locally. Check chat errors separately. TanStack AI can reopen a failed request. With AI SDK, confirm the server outcome before requesting another decision.

## Parts

Approval, ApprovalTitle, ApprovalPreview, ApprovalNote, ApprovalActions, ApprovalResult.
Place parts directly inside Approval. Omit ApprovalActions for the default buttons.

## Props

| Name       | Type                                           | Default     | Description                                                         |
| ---------- | ---------------------------------------------- | ----------- | ------------------------------------------------------------------- |
| state      | `StepState`                                    | required    | Current step state                                                  |
| request    | `StepRequest`                                  | —           | Stable request ID, answer and automatic flag                        |
| onRespond  | `(approved: boolean) => void \| Promise<void>` | required    | Throw or reject to allow another attempt                            |
| onAskAgain | `() => void`                                   | —           | Offer another request after denial                                  |
| labels     | `ApprovalProps["labels"]`                      | English     | Override status and action text                                     |
| children   | `Element`                                      | required    | Parts, a plain command string for Preview, or custom Result content |
| title      | `string`                                       | State label | Result heading                                                      |
| note       | `string`                                       | —           | Result detail                                                       |
| class      | `string`                                       | —           | Additional classes                                                  |

## Accessibility

The question is a polite status. It takes no focus and has no global shortcut.
When a focused button becomes disabled, focus moves to the card. Inactive content is inert.
Keep the title, preview and note mounted across states. Long commands wrap in full.
For control characters, invisible formatting or outer whitespace, compare the extra escaped JSON line before approving.
A result that needs more lines than the question makes the card grow, so errors are never cut off.
