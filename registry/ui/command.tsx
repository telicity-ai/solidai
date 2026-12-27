import * as K from "@kobalte/core/listbox"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { createMemo, createSignal, createUniqueId, omit, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"

export interface CommandOption {
  id: string
  name: string
  hint?: string
  disabled?: boolean
}
export type CommandProps = Omit<
  ComponentProps<"div">,
  "children" | "onSelect"
> & {
  options: CommandOption[]
  onSelect: (id: string) => void
  value?: string
  placeholder?: string
  emptyLabel?: string
}
export function Command(p: CommandProps) {
  const id = createUniqueId()
  const [query, setQuery] = createSignal("")
  const matches = createMemo(() =>
    p.options.filter((o) =>
      o.name.toLowerCase().includes(query().trim().toLowerCase()),
    ),
  )
  // Enter picks the first match, so that row is marked while a query is typed.
  const first = createMemo(() =>
    query().trim() ? matches().find((o) => !o.disabled)?.id : undefined,
  )
  function choose(key?: string) {
    if (key !== undefined && matches().some((o) => o.id === key && !o.disabled))
      p.onSelect(key)
  }
  return (
    <div
      data-slot="command"
      class={cn("min-w-0 text-sm", p.class as ClassValue)}
      {...omit(
        p,
        "class",
        "options",
        "onSelect",
        "value",
        "placeholder",
        "emptyLabel",
      )}
    >
      <CommandInput
        aria-label={p.placeholder ?? "Search"}
        aria-controls={id}
        placeholder={p.placeholder ?? "Search"}
        value={query()}
        onInput={(e) => setQuery(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
          if (e.key === "Enter") {
            e.preventDefault()
            if (!e.repeat) choose(first())
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            const items = document
              .getElementById(id)
              ?.querySelectorAll<HTMLElement>(
                "[role=option]:not([aria-disabled=true])",
              )
            items?.[e.key === "ArrowDown" ? 0 : items.length - 1]?.focus()
          }
        }}
      />
      <CommandList
        id={id}
        aria-label={p.placeholder ?? "Search"}
        options={matches()}
        optionValue="id"
        optionTextValue="name"
        optionDisabled="disabled"
        value={p.value === undefined ? [] : [p.value]}
        allowDuplicateSelectionEvents
        disallowEmptySelection
        selectOnFocus={false}
        onChange={(keys) => choose([...keys][0])}
        renderItem={(item) => (
          <CommandItem
            item={item}
            data-first={item.key === first() ? "true" : undefined}
          >
            <K.ItemLabel class="min-w-0 flex-1">
              {item.rawValue.name}
            </K.ItemLabel>
            <Show when={item.rawValue.hint}>
              <K.ItemDescription class="text-muted-foreground group-data-first/item:text-foreground group-hover/item:text-foreground group-focus/item:text-foreground">
                {item.rawValue.hint}
              </K.ItemDescription>
            </Show>
          </CommandItem>
        )}
      />
      <Show when={!matches().length}>
        <CommandEmpty>{p.emptyLabel ?? "No results"}</CommandEmpty>
      </Show>
    </div>
  )
}
export function CommandInput(p: ComponentProps<"input">) {
  return (
    <input
      data-slot="command-input"
      type="search"
      class={cn(
        "mb-2 min-h-10 w-full rounded-option bg-muted px-3 outline-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base",
        p.class as ClassValue,
      )}
      {...omit(p, "class")}
    />
  )
}
export function CommandList(p: ComponentProps<typeof K.Root<CommandOption>>) {
  return (
    <K.Root<CommandOption>
      data-slot="command-list"
      class={cn(
        "max-h-[min(45dvh,20rem)] overflow-auto overscroll-contain",
        p.class as ClassValue,
      )}
      {...omit(p, "class")}
    />
  )
}
export function CommandItem(p: ComponentProps<typeof K.Item<"li">>) {
  return (
    <K.Item
      data-slot="command-item"
      class={cn(
        "group/item flex min-h-9 cursor-pointer items-center gap-2 rounded-option px-3 py-1.5 wrap-anywhere pointer-coarse:min-h-11 data-disabled:opacity-40 aria-selected:font-semibold data-first:bg-muted pointer-fine:hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2",
        p.class as ClassValue,
      )}
      {...omit(p, "class")}
    />
  )
}
export function CommandEmpty(p: ComponentProps<"div">) {
  return (
    <div
      role="status"
      data-slot="command-empty"
      class={cn("p-3 text-muted-foreground", p.class as ClassValue)}
      {...omit(p, "class")}
    />
  )
}
