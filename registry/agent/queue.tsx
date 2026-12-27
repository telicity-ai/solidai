// biome-ignore-all lint/a11y/useSemanticElements: custom focus behavior on ARIA groups and controls
import type { ComponentProps } from "@solidjs/web"
import type { QueueItem } from "@solidual/core"
import type { ClassValue } from "clsx"
import { GripVertical, Pencil, Send, X } from "lucide"
import { For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import {
  type Action,
  createListEditor,
  createReorder,
} from "~/registry/lib/reorder"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type QueueProps = ComponentProps<"div"> & {
  items: readonly QueueItem[]
  onReorder: (items: QueueItem[]) => Action
  onRemove: (id: string) => Action
  onEdit?: (id: string, text: string) => Action
  onSendNow?: (id: string) => Action
}

export function Queue(p: QueueProps) {
  const items = () => p.items
  const sort = createReorder(items, (list) => p.onReorder(list))
  let root!: HTMLDivElement
  const { editing, draft, write, focus, edit, cancelEdit, save, confirm, ask } =
    createListEditor(
      items,
      () => root,
      sort,
      (id, text) => p.onEdit?.(id, text),
    )
  // The row goes away on success, so focus moves on to its neighbor.
  function leave(id: string, action?: (id: string) => Action) {
    const index = items().findIndex((x) => x.id === id),
      item = items()[index]
    if (!item) return
    const focused = root.contains(document.activeElement)
    if (focused) root.focus()
    void sort.run(
      () => action?.(id),
      () => {
        if (confirm() !== undefined && confirm() !== id) return
        ask(undefined)
        if (focused) focus(items()[index]?.id ?? items()[index - 1]?.id ?? "")
      },
    )
  }

  return (
    <Show when={items().length > 0}>
      <div
        data-slot="queue"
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
          "items",
          "onReorder",
          "onEdit",
          "onRemove",
          "onSendNow",
        )}
      >
        <div data-reorder-list="" class="@container grid min-w-0">
          <For each={items()} keyed={(x) => x.id}>
            {(item, i) => {
              const id = () => item().id
              return (
                <div
                  {...sort.row(id(), i())}
                  class="grid min-w-0 items-center rounded-option motion-reduce:transition-none! data-lifted:relative data-lifted:z-10 data-lifted:bg-muted"
                >
                  <div
                    class="col-start-1 row-start-1 flex min-w-0 items-center gap-1 [&[inert]]:invisible"
                    inert={confirm() === id()}
                  >
                    <button
                      type="button"
                      class="flex h-8 w-8 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-muted-foreground aria-pressed:cursor-grabbing pointer-coarse:h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                      aria-label={`Move ${item().text}`}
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
                          <span class="flex min-w-0 flex-1 flex-col gap-1 @[15rem]:flex-row @[15rem]:items-center">
                            <span class="min-w-0 flex-1 whitespace-pre-wrap">
                              {item().text}
                            </span>
                            <Show when={i() === 0}>
                              <span class="shrink-0 text-xs text-muted-foreground">
                                Next
                              </span>
                            </Show>
                          </span>
                          <Show when={p.onSendNow}>
                            <Button
                              variant="ghost"
                              size="icon"
                              class="text-muted-foreground"
                              aria-label={`Send now ${item().text}`}
                              onClick={() => leave(id(), p.onSendNow)}
                            >
                              <Icon icon={Send} />
                            </Button>
                          </Show>
                          <Show when={p.onEdit}>
                            <Button
                              variant="ghost"
                              size="icon"
                              class="text-muted-foreground"
                              aria-label={`Edit ${item().text}`}
                              disabled={sort.busy()}
                              onClick={() => edit(id(), item().text)}
                            >
                              <Icon icon={Pencil} />
                            </Button>
                          </Show>
                          <Button
                            variant="ghost"
                            size="icon"
                            class="text-muted-foreground"
                            aria-label={`Remove ${item().text}`}
                            onClick={(e) => {
                              const row =
                                e.currentTarget.closest("[data-reorder-row]")
                              if (sort.busy()) return
                              ask(id())
                              queueMicrotask(() =>
                                row
                                  ?.querySelector<HTMLElement>("[data-cancel]")
                                  ?.focus(),
                              )
                            }}
                          >
                            <Icon icon={X} />
                          </Button>
                        </>
                      }
                    >
                      <input
                        aria-label="Message"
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
                  <div
                    role="group"
                    class="col-start-1 row-start-1 flex flex-wrap items-center justify-end gap-2 [&[inert]]:invisible"
                    inert={confirm() !== id()}
                    ref={(el) => {
                      el.addEventListener("keydown", (e) => {
                        if (e.key === "Escape") {
                          e.preventDefault()
                          e.stopPropagation()
                          if (sort.busy()) return
                          ask(undefined)
                          focus(id())
                        }
                      })
                    }}
                  >
                    <span class="mr-auto">Remove?</span>
                    <Button
                      class="order-last"
                      data-cancel=""
                      variant="ghost"
                      onClick={() => {
                        if (sort.busy()) return
                        ask(undefined)
                        focus(id())
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        if (confirm() === id()) leave(id(), p.onRemove)
                      }}
                    >
                      Remove
                    </Button>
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
      </div>
    </Show>
  )
}
