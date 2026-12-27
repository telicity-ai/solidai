import type { ComponentProps } from "@solidjs/web"
import type { Source } from "@solidual/core"
import { safeHref } from "@solidual/markdown"
import type { ClassValue } from "clsx"
import { ChevronDown, FileText, Globe } from "lucide"
import { For, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/registry/ui/collapsible"
import { Icon } from "~/registry/ui/icon"

export type SourcesProps = Omit<
  ComponentProps<typeof Collapsible>,
  "children"
> & {
  sources: Source[]
  label?: (count: number) => string
  newTabLabel?: string
}
export function Sources(p: SourcesProps) {
  const count = () => p.sources.length
  return (
    <Collapsible
      data-slot="sources"
      class={cn("min-w-0", p.class as ClassValue)}
      {...omit(p, "sources", "class", "label", "newTabLabel")}
    >
      <CollapsibleTrigger
        disabled={!count()}
        class="group max-w-full wrap-anywhere pointer-coarse:min-h-11"
      >
        {p.label?.(count()) ??
          (count() === 1 ? "1 source" : `${count()} sources`)}
        <Icon icon={ChevronDown} class="group-aria-expanded:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul>
          <For each={p.sources} keyed={(s) => s.id}>
            {(s) => (
              <li class="flex min-h-9 items-center gap-2 wrap-anywhere">
                <Icon icon={s().kind === "file" ? FileText : Globe} />
                <Show
                  when={safeHref(s().url ?? "")}
                  fallback={<span>{s().title}</span>}
                >
                  {(href) => (
                    <a
                      class="inline-flex min-h-9 items-center text-foreground underline-offset-4 pointer-fine:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:min-h-11"
                      href={href()}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s().title || href()}
                      <span class="sr-only">
                        {p.newTabLabel ?? " (opens in a new tab)"}
                      </span>
                    </a>
                  )}
                </Show>
              </li>
            )}
          </For>
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
