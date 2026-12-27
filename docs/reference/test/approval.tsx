// A minimal Approval, only here to prove Kobalte and conditional classes work. The real one is in docs/components.md.
import { createContext, Show, useContext, type Element as SolidElement } from "solid-js"
import type { StepState } from "../src/core"
import * as Button from "@kobalte/core/button"

export interface ApprovalProps { state: StepState; onRespond: (ok: boolean) => void; children: SolidElement }
export function Approval(props: ApprovalProps) {
  return (
    <div data-slot="approval" data-state={props.state} class={["card", { live: props.state === "waiting" }]}>
      {props.children}
      <Show when={props.state === "waiting"}>
        <Button.Root onClick={() => props.onRespond(false)}>Deny</Button.Root>
        <Button.Root onClick={() => props.onRespond(true)}>Approve</Button.Root>
      </Show>
    </div>
  )
}
