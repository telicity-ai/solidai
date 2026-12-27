import type { ComponentProps } from "@solidjs/web"
import type { Run, StepRequest, StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { omit, Show } from "solid-js"
import { AgentInbox } from "~/registry/agent/agent-inbox"
import {
  Approval,
  ApprovalNote,
  ApprovalPreview,
  ApprovalResult,
  ApprovalTitle,
} from "~/registry/agent/approval"
import { cn } from "~/registry/lib/cn"

export interface RequestCardData extends StepRequest {
  title: string
  command: string
  /** What happened, once it is known: "Ran the migration". */
  result?: string
  state: StepState
}
export function RequestCard(p: {
  item: RequestCardData
  respond: (approved: boolean) => void | Promise<void>
}) {
  return (
    <Approval
      state={p.item.state}
      request={p.item}
      onRespond={(ok) => p.respond(ok)}
    >
      <ApprovalTitle>{p.item.title}</ApprovalTitle>
      <ApprovalPreview>{p.item.command}</ApprovalPreview>
      <ApprovalNote>{p.item.note}</ApprovalNote>
      <ApprovalResult
        title={p.item.result ?? p.item.title}
        note={
          p.item.result
            ? undefined
            : p.item.state.charAt(0).toUpperCase() + p.item.state.slice(1)
        }
      />
    </Approval>
  )
}

export type FrameProps = Omit<ComponentProps<"div">, "children">
export function BlockFrame(
  p: ComponentProps<"div"> & {
    runs: readonly Run[]
    selected?: string
    listLabel: string
    example: boolean
    selectItem: (id: string) => void | Promise<void>
  },
) {
  return (
    <div
      class={cn(
        "@container h-full min-w-0 overflow-hidden rounded-card bg-card text-sm text-card-foreground shadow-card wrap-anywhere",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "children",
        "runs",
        "selected",
        "listLabel",
        "example",
        "selectItem",
      )}
    >
      <div class="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_minmax(0,0.45fr)] @[681px]:grid-cols-[minmax(0,1fr)_270px] @[681px]:grid-rows-[auto_minmax(0,1fr)] @[981px]:grid-cols-[240px_minmax(0,1fr)_296px] @[981px]:grid-rows-[minmax(0,1fr)]">
        <section
          aria-label={p.listLabel}
          class="col-span-full min-w-0 overflow-auto bg-muted/30 p-2.5 @[981px]:col-span-1 @[981px]:py-4"
        >
          <div class="flex flex-wrap justify-between gap-1 px-1 font-medium">
            {p.listLabel}
            <Show when={p.example}>
              <span class="text-muted-foreground font-normal">Example</span>
            </Show>
          </div>
          <AgentInbox
            runs={p.runs.map(
              ({ id, title, state, runs, startedAt, endedAt }) => ({
                id,
                title,
                state,
                runs,
                startedAt,
                endedAt,
              }),
            )}
            value={p.selected}
            onValueChange={(id) => p.selectItem(id)}
            class="bg-transparent shadow-none p-1 @max-[981px]:**:data-[slot=inbox-list]:flex @max-[981px]:**:data-[slot=inbox-list]:gap-2 @max-[981px]:[&_button]:w-52 @max-[981px]:[&_button]:shrink-0 [&_button]:min-h-11 [&_button]:px-2 [&_button[aria-current]]:bg-card [&_button[aria-current]]:shadow-control"
          />
        </section>
        {p.children}
      </div>
    </div>
  )
}

export const center =
  "min-h-0 min-w-0 p-3 @[561px]:p-5 @[861px]:px-[clamp(20px,4cqw,44px)] @[861px]:py-6"
export const side =
  "min-h-0 min-w-0 overflow-auto grid content-start gap-6 border-border border-t @[681px]:border-t-0 @[681px]:border-l p-4 @[861px]:p-5"
