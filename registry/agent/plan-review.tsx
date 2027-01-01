// biome-ignore-all lint/a11y/useSemanticElements: custom focus behavior on ARIA groups and controls

import type { Step } from "@solidai/core"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { GripVertical, Pencil, X } from "lucide"
import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  Show,
} from "solid-js"
import { Plan } from "~/registry/agent/plan"
import { cn } from "~/registry/lib/cn"
import {
  type Action,
  createListEditor,
  createReorder,
} from "~/registry/lib/reorder"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type PlanReviewProps = Omit<ComponentProps<"div">, "onChange"> & {
  steps: readonly Step[]
  onChange: (steps: Step[]) => Action
  onStart: () => Action
  onReject?: () => Action
}

export function PlanReview(p: PlanReviewProps) {
  const items = () => p.steps
  const sort = createReorder(items, (list) => p.onChange(list))
  let root!: HTMLDivElement
  const { editing, draft, write, focus, edit, cancelEdit, save } =
    createListEditor(
      items,
      () => root,
      sort,
      (id, text) =>
        p.onChange(
          items().map((x) => (x.id === id ? { ...x, title: text } : x)),
        ),
    )
  function remove(id: string) {
    const index = items().findIndex((x) => x.id === id),
      item = items()[index]
    if (!item) return
    const focused = root.contains(document.activeElement)
    if (focused) root.focus()
    void sort.run(
      () => p.onChange(items().filter((x) => x.id !== id)),
      () => {
        remember({ item, index })
        if (focused) focus(items()[index]?.id ?? items()[index - 1]?.id ?? "")
      },
    )
  }

  const [started, start] = createSignal(false),
    [rejected, reject] = createSignal(false)
  const [deleted, remember] = createSignal<{ item: Step; index: number }>()
  createEffect(
    createMemo(() => p.id),
    () => {
      start(false)
      reject(false)
      remember(undefined)
    },
    { defer: true },
  )
  const prefix = createUniqueId()
  let serial = 0
  function undo() {
    const last = deleted()
    if (!last) return
    const copy = [...items()]
    copy.splice(last.index, 0, last.item)
    void sort.run(
      () => p.onChange(copy),
      () => {
        remember(undefined)
        focus(last.item.id)
      },
    )
  }
  function add() {
    let id: string
    do {
      id = `${prefix}-step-${serial++}`
    } while (items().some((x) => x.id === id))
    void sort.run(
      () =>
        p.onChange([
          ...items(),
          { id, title: "New step", state: "queued", kind: "tool" },
        ]),
      () => {
        edit(id, "New step")
      },
    )
  }

  function submit(yes: boolean) {
    if (started() || rejected()) return
    if (root.contains(document.activeElement)) root.focus()
    void sort.run(
      () => (yes ? p.onStart() : p.onReject?.()),
      () => (yes ? start(true) : reject(true)),
    )
  }

  return (
    <div
      data-slot="plan-review"
      tabindex={-1}
      role="group"
      ref={root}
      class={cn(
        "grid min-w-0 gap-3 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "children",
        "steps",
        "onChange",
        "onStart",
        "onReject",
      )}
    >
      <Show
        when={!started() && !rejected()}
        fallback={
          <Show when={started()} fallback="Rejected">
            <Plan class="p-0 shadow-none" steps={items()} />
          </Show>
        }
      >
        <div data-reorder-list="" class="grid min-w-0">
          <For each={items()} keyed={(x) => x.id}>
            {(item, index) => {
              const id = () => item().id
              return (
                <div
                  {...sort.row(id(), index())}
                  class="grid min-w-0 items-center rounded-option motion-reduce:transition-none! data-lifted:relative data-lifted:z-10 data-lifted:bg-muted"
                >
                  <div class="col-start-1 row-start-1 flex min-w-0 items-center gap-1">
                    <button
                      type="button"
                      class="flex h-8 w-8 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-muted-foreground aria-pressed:cursor-grabbing pointer-coarse:h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                      aria-label={`Move ${item().title}`}
                      aria-pressed={sort.lifted() === id() ? "true" : "false"}
                      onKeyDown={(e) => sort.key(e, id())}
                      onPointerDown={(e) => sort.pointer(e, id())}
                    >
                      <Icon icon={GripVertical} />
                    </button>
                    <Show
                      when={editing() === id()}
                      fallback={
                        <>
                          <span class="min-w-0 flex-1 whitespace-pre-wrap">
                            {item().title}
                          </span>

                          <Button
                            variant="ghost"
                            size="icon"
                            class="text-muted-foreground"
                            aria-label={`Edit ${item().title}`}
                            disabled={sort.busy()}
                            onClick={() => edit(id(), item().title)}
                          >
                            <Icon icon={Pencil} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            class="text-muted-foreground"
                            aria-label={`Remove ${item().title}`}
                            onClick={() => remove(id())}
                          >
                            <Icon icon={X} />
                          </Button>
                        </>
                      }
                    >
                      <input
                        aria-label="Step title"
                        class="min-w-0 flex-1 rounded-md bg-muted p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                        readonly={sort.busy()}
                        value={draft()}
                        onInput={(e) => write(e.currentTarget.value)}
                        onKeyDown={(e) => {
                          if (e.isComposing || e.keyCode === 229) return
                          if (e.key === "Enter") {
                            e.preventDefault()
                            save(id())
                          }
                          if (e.key === "Escape") {
                            e.stopPropagation()
                            e.preventDefault()
                            cancelEdit(id())
                          }
                        }}
                      />
                      <Button
                        variant="soft"
                        disabled={!draft().trim()}
                        onClick={() => save(id())}
                      >
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Cancel"
                        onClick={() => {
                          cancelEdit(id())
                        }}
                      >
                        <Icon icon={X} />
                      </Button>
                    </Show>
                  </div>
                </div>
              )
            }}
          </For>
        </div>
        <span role="status" class="sr-only">
          {sort.message()}
        </span>
        <Show when={sort.error()}>
          <span role="alert" class="text-failure">
            Could not save. Try again
          </span>
        </Show>

        <div class="flex flex-wrap items-center gap-x-1 gap-y-3">
          <Button
            variant="ghost"
            disabled={sort.busy() || !!editing()}
            onClick={add}
          >
            Add step
          </Button>
          <Show
            when={
              deleted() && !items().some((x) => x.id === deleted()?.item.id)
            }
          >
            <Button variant="soft" onClick={undo}>
              Undo
            </Button>
          </Show>
          <Show when={p.onReject}>
            <Button variant="outline" onClick={() => submit(false)}>
              Reject
            </Button>
          </Show>
          <Button
            class="grow"
            disabled={
              sort.busy() ||
              !items().length ||
              items().some((x) => !x.title.trim()) ||
              !!editing() ||
              !!sort.lifted()
            }
            onClick={() => submit(true)}
          >
            Start
          </Button>
        </div>
      </Show>
    </div>
  )
}
