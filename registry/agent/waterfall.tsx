import {
  formatCost,
  formatDuration,
  type Span,
  type StepState,
} from "@solidual/core"
import type { ClassValue } from "clsx"
import { ChevronRight } from "lucide"
import { createMemo, For, omit, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { createNow } from "~/registry/lib/now"
import {
  axis,
  barClass,
  barStyle,
  duration,
  interval,
  slowest,
} from "~/registry/lib/timeline"
import { createTree, type TreeNode, type TreeProps } from "~/registry/lib/tree"
import { Icon } from "~/registry/ui/icon"

export type WaterfallProps = TreeProps & {
  spans: Span[]
  now?: number
  labels?: Partial<Record<StepState, string>>
}

function branch(span: Span): TreeNode<Span> {
  return {
    key: span.id,
    value: span.id,
    label: span.title,
    data: span,
    children: span.spans?.map(branch),
  }
}
export function Waterfall(p: WaterfallProps) {
  const nodes = createMemo(() => p.spans.map(branch))
  const tree = createTree(p, nodes)
  const all = createMemo(() => {
    const spans: Span[] = []
    function visit(node: TreeNode<Span>) {
      spans.push(node.data)
      node.children?.forEach(visit)
    }
    nodes().forEach(visit)
    return spans
  })
  const clock = createNow(
    () => p.now === undefined && all().some((s) => s.endedAt === undefined),
  )
  const now = () => p.now ?? clock()
  const scale = createMemo(() => axis(all(), now()))
  const costs = createMemo(() =>
    all().some((s) => formatCost(s.cost) !== undefined),
  )
  const marker = createMemo(() => {
    const target = slowest(all(), now())
    if (!target) return
    const visible = new Set(tree.rows().map((r) => r.key))
    function find(list: TreeNode<Span>[]): string | undefined {
      for (const node of list) {
        if (node.data === target) return node.key
        const child = node.children && find(node.children)
        if (child !== undefined) return visible.has(child) ? child : node.key
      }
    }
    return { key: find(nodes()), target: target.id }
  })
  return (
    <div
      data-slot="waterfall"
      role="tree"
      aria-label="Spans"
      tabindex="0"
      aria-activedescendant={tree.activeId()}
      class={cn(
        costs()
          ? "grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,14%)_minmax(0,17%)]"
          : "grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,16%)]",
        "group/tree grid @container min-w-0 gap-x-2 rounded-card bg-card p-4 text-sm text-card-foreground shadow-card focus-visible:outline-none empty:focus-visible:outline-2 empty:focus-visible:outline-offset-2 empty:focus-visible:outline-foreground",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "spans",
        "now",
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
          const state = () => row().data.state
          const time = () => interval(row().data, now())
          const item = () => tree.item(row(), index())
          return (
            <div
              {...item()}
              class={cn(
                item().class,
                "col-span-full grid grid-cols-subgrid py-1 ps-1!",
              )}
              data-active={tree.active(index()) ? "true" : undefined}
              data-slot="waterfall-row"
              data-state={state()}
            >
              <div
                class="min-w-0"
                style={{
                  "padding-inline-start": `min(20%, ${(row().level - 1) * 12}px)`,
                }}
              >
                <div class="flex items-center gap-1">
                  <Show when={row().children?.length}>
                    <span
                      data-disclose
                      class="relative flex size-4 shrink-0 items-center justify-center after:absolute after:-inset-x-1 after:-inset-y-2 pointer-coarse:after:-inset-y-3.5"
                    >
                      <Icon
                        icon={ChevronRight}
                        class={cn(
                          "size-3",
                          tree.expanded(row()) && "rotate-90",
                        )}
                      />
                    </span>
                  </Show>
                  <span class="truncate" title={row().label}>
                    {row().label}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-x-1 text-xs wrap-anywhere">
                  <StateIcon state={state()} class="size-3" />
                  <span class="text-muted-foreground group-aria-selected/row:text-foreground">
                    {p.labels?.[state()] ??
                      state().charAt(0).toUpperCase() + state().slice(1)}
                  </span>
                  <span class="font-medium empty:hidden">
                    {marker()?.key !== row().key
                      ? ""
                      : marker()?.target === row().key
                        ? "Slowest"
                        : "Slowest inside"}
                  </span>
                </div>
              </div>
              <div class="relative h-5" aria-hidden="true">
                <span
                  data-slot="waterfall-bar"
                  class={cn("absolute h-full rounded-md", barClass(state()))}
                  style={barStyle(time(), scale())}
                />
              </div>
              <span class="text-right text-[13px] tabular-nums wrap-anywhere">
                {formatDuration(duration(time()))}
              </span>
              <Show when={costs()}>
                <span
                  data-slot="waterfall-cost"
                  class="text-right text-[13px] tabular-nums wrap-anywhere"
                >
                  {formatCost(row().data.cost)}
                </span>
              </Show>
              <Show when={tree.error(row().key)}>
                <span role="alert" class="col-span-full wrap-anywhere">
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
