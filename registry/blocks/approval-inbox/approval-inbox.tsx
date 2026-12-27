// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scrollable regions need keyboard access even when they contain only text.
import { createMemo, For, omit, Show } from "solid-js"
import { Diff } from "~/registry/agent/diff"
import { Trace } from "~/registry/agent/trace"
import {
  BlockFrame,
  center,
  type FrameProps,
  RequestCard,
  side,
} from "~/registry/blocks/block-frame"
import { exampleRequests, type InboxRequest } from "./data"

export type InboxAction = { requestId: string; runId: string } & (
  | { type: "select" }
  | { type: "respond"; approved: boolean }
)
export type ApprovalInboxProps = FrameProps & {
  requests?: readonly InboxRequest[]
  example?: boolean
  value?: string
  onAction: (action: InboxAction) => void | Promise<void>
}
export function ApprovalInbox(p: ApprovalInboxProps) {
  const requests = () => p.requests ?? exampleRequests
  const selected = createMemo(
    () => requests().find((r) => r.id === p.value) ?? requests()[0],
  )
  return (
    <BlockFrame
      data-slot="approval-inbox"
      {...omit(p, "requests", "value", "example", "onAction")}
      listLabel="Requests"
      runs={requests()}
      selected={selected()?.id}
      example={p.example || !p.requests}
      selectItem={(requestId) => {
        const item = requests().find((r) => r.id === requestId)
        if (item)
          return p.onAction({ type: "select", requestId, runId: item.runId })
      }}
    >
      <For
        each={[selected()].filter((r) => r !== undefined)}
        keyed={(r) => r.id}
        fallback={<p class={center}>No requests to review.</p>}
      >
        {(item) => (
          <>
            <section
              aria-label="Request"
              tabindex="0"
              class={`${center} grid content-start gap-5 overflow-auto`}
            >
              <RequestCard
                item={item()}
                respond={(approved) =>
                  p.onAction({
                    type: "respond",
                    requestId: item().id,
                    runId: item().runId,
                    approved,
                  })
                }
              />
              <div class="grid gap-2">
                <h2 class="m-0! text-sm! font-medium tracking-normal!">
                  Why it’s needed
                </h2>
                <p class="text-muted-foreground">{item().reason}</p>
              </div>
              <Show when={item().file}>
                {(file) => (
                  <Diff file={file()} class="bg-muted/30 shadow-none" />
                )}
              </Show>
            </section>
            <section aria-label="Request details" tabindex="0" class={side}>
              <div class="grid gap-3">
                <h2 class="m-0! text-sm! font-medium tracking-normal!">
                  So far
                </h2>
                <Trace
                  steps={[
                    ...item().steps,
                    {
                      kind: "approval",
                      id: item().id,
                      state: item().state,
                      title: item().title,
                    },
                  ]}
                />
              </div>
              <div class="grid gap-3">
                <h2 class="m-0! text-sm! font-medium tracking-normal!">
                  Your past answers
                </h2>
                <Show
                  when={item().history.length}
                  fallback={<p>No past answers.</p>}
                >
                  <Trace steps={item().history} />
                </Show>
              </div>
            </section>
          </>
        )}
      </For>
    </BlockFrame>
  )
}
