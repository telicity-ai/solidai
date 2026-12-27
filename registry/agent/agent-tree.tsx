import { type Run, type StepState, summarize } from "@solidual/core"
import type { ClassValue } from "clsx"
import { ChevronRight } from "lucide"
import { createMemo, For, omit, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { createTree, type TreeNode, type TreeProps } from "~/registry/lib/tree"
import { Icon } from "~/registry/ui/icon"

export type AgentTreeProps = TreeProps & {
  run: Run
  labels?: Partial<Record<StepState, string>>
}
type Agent = { state: StepState; summary: StepState }
function branch(run: Run, parent = ""): TreeNode<Agent> {
  const key = `${parent}/${JSON.stringify(run.id)}`
  const children = run.runs?.map((child) => branch(child, key)) ?? []
  return {
    key,
    value: run.id,
    label: run.title,
    children,
    data: {
      state: run.state,
      summary: summarize([run.state, ...children.map((c) => c.data.summary)]),
    },
  }
}
export function AgentTree(p: AgentTreeProps) {
  const tree = createTree(p, () => [branch(p.run)])
  return (
    <div
      data-slot="agent-tree"
      role="tree"
      aria-label="Agents"
      tabindex="0"
      aria-activedescendant={tree.activeId()}
      class={cn(
        "group/tree min-w-0 rounded-card bg-card p-4 text-sm text-card-foreground shadow-card focus-visible:outline-none empty:focus-visible:outline-2 empty:focus-visible:outline-offset-2 empty:focus-visible:outline-foreground",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "run",
        "labels",
        "value",
        "defaultValue",
        "onValueChange",
        "errorLabel",
        "onKeyDown",
        "onClick",
        "onFocus",
        "onCompositionEnd",
      )}
      {...tree.events}
    >
      <For each={tree.rows()} keyed={(r) => r.key}>
        {(row, index) => {
          const state = createMemo(() =>
            tree.expanded(row()) === false
              ? row().data.summary
              : row().data.state,
          )
          return (
            <div
              {...tree.item(row(), index())}
              data-active={tree.active(index()) ? "true" : undefined}
              data-slot="agent-node"
              data-state={state()}
            >
              <Show when={row().level > 1}>
                <span
                  aria-hidden="true"
                  class="absolute inset-y-0 -ml-1 border-l border-border"
                />
              </Show>
              {/* The arrow accepts presses beyond its 16px drawing. */}
              <span
                data-disclose
                class="relative flex size-4 shrink-0 items-center justify-center after:absolute after:-inset-x-1.5 after:-inset-y-2 pointer-coarse:after:-inset-y-3.5"
              >
                <Show when={row().children?.length}>
                  <Icon
                    icon={ChevronRight}
                    class={cn("size-3", tree.expanded(row()) && "rotate-90")}
                  />
                </Show>
              </span>
              <StateIcon state={state()} />
              <span
                class={cn(
                  "min-w-0 flex-1 truncate",
                  state() === "done" &&
                    "text-muted-foreground group-hover/row:text-foreground group-aria-selected/row:text-foreground",
                )}
                title={row().label}
              >
                {row().label}
              </span>
              <span
                class={cn(
                  "max-w-1/2 text-[13px] text-muted-foreground wrap-anywhere",
                  state() === "waiting" && "text-foreground",
                  state() === "failed"
                    ? "text-failure"
                    : "group-hover/row:text-foreground group-aria-selected/row:text-foreground",
                )}
              >
                {p.labels?.[state()] ??
                  state().charAt(0).toUpperCase() + state().slice(1)}
              </span>
              <Show when={tree.error(row().key)}>
                <span role="alert" class="min-w-0 wrap-anywhere">
                  {p.errorLabel ?? "Could not select. Try again."}
                </span>
              </Show>
            </div>
          )
        }}
      </For>
    </div>
  )
}
