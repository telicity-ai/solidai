import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { ChevronDown, X } from "lucide"
import {
  createMemo,
  createSignal,
  type Element,
  For,
  omit,
  Show,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type ArtifactProps = Omit<
  ComponentProps<"section">,
  "children" | "title" | "onClose"
> & {
  title: string
  versions?: readonly { id: string; label: string }[]
  version?: string
  onVersionChange?: (id: string) => void
  children: Element | ((version: string | undefined) => Element)
  actions?: Element
  onClose?: () => void
}
export function Artifact(p: ArtifactProps) {
  const versions = () => p.versions ?? []
  const latest = () => versions().at(-1)?.id
  const [choice, choose] = createSignal<{ id: string }>()
  type Selection = {
    id: string | undefined
    choice: ReturnType<typeof choice>
    removed: boolean
  }
  const selection = createMemo<Selection>((previous) => {
    const request = choice()
    const wanted =
      p.version ?? (request !== previous?.choice ? request?.id : previous?.id)
    // An owner may name a version without listing any.
    const removed =
      wanted !== undefined &&
      (versions().length > 0 || p.version === undefined) &&
      !versions().some((v) => v.id === wanted)
    return {
      id: removed || wanted === undefined ? latest() : wanted,
      choice: request,
      removed,
    }
  })
  const current = createMemo(() => selection().id)
  // Keep the scroll container through streaming updates, remount it across versions.
  const page = createMemo(() => ({ id: current() }))
  const older = () => current() !== latest()
  function switchTo(id: string) {
    if (p.version === undefined) choose({ id })
    p.onVersionChange?.(id)
  }
  return (
    <section
      data-slot="artifact"
      aria-label={p.title}
      class={cn(
        "flex min-w-0 flex-col gap-2 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "title",
        "versions",
        "version",
        "onVersionChange",
        "children",
        "actions",
        "onClose",
      )}
    >
      <div class="flex flex-wrap items-center gap-2">
        <span class="min-w-0 flex-1 basis-28 font-medium">{p.title}</span>
        <Show when={versions().length === 1}>
          <span class="text-muted-foreground">{versions()[0]?.label}</span>
        </Show>
        <Show when={versions().length > 1}>
          <span class="relative inline-flex max-w-full items-center">
            <select
              aria-label="Version"
              value={current()}
              class="min-h-8 max-w-full appearance-none truncate rounded-full bg-secondary pr-8 pl-3 text-secondary-foreground focus-visible:outline-2 pointer-coarse:min-h-11"
              onChange={(event) => {
                const next = event.currentTarget.value
                event.currentTarget.value = current() ?? ""
                if (!event.defaultPrevented) switchTo(next)
              }}
            >
              <For each={versions()} keyed={(v) => v.id}>
                {(v) => <option value={v().id}>{v().label}</option>}
              </For>
            </select>
            <Icon
              icon={ChevronDown}
              class="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground"
            />
          </span>
        </Show>
        {p.actions}
        <Show when={p.onClose}>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close"
            onClick={() => p.onClose?.()}
          >
            <Icon icon={X} />
          </Button>
        </Show>
      </div>
      <div
        role="status"
        class="flex flex-wrap items-center gap-2 text-muted-foreground empty:hidden"
      >
        <Show when={selection().removed}>
          {latest() === undefined
            ? "Version removed."
            : "Version removed. Showing the latest version."}
        </Show>
        <Show when={older()}>
          Earlier version
          <Button
            variant="soft"
            onClick={(e) => {
              const id = latest()
              if (id === undefined || e.defaultPrevented) return
              e.currentTarget
                .closest("section")
                ?.querySelector("select")
                ?.focus()
              switchTo(id)
            }}
          >
            New version
          </Button>
        </Show>
      </div>
      <Show keyed when={page()}>
        {(version) => (
          <section
            data-slot="artifact-body"
            aria-label="Document"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users scroll the document.
            tabindex={0}
            class="min-h-0 overflow-auto focus-visible:outline-2"
          >
            {typeof p.children === "function"
              ? p.children(version.id)
              : p.children}
          </section>
        )}
      </Show>
    </section>
  )
}
