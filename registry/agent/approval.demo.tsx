import type { StepState } from "@solidual/core"
import { createSignal } from "solid-js"
import {
  Approval,
  ApprovalNote,
  ApprovalPreview,
  ApprovalTitle,
} from "~/registry/agent/approval"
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
