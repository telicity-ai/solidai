import * as K from "@kobalte/core/select"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Select<T>(
  props: ComponentProps<typeof K.Root<T, never, "div">>,
) {
  return (
    <K.Root
      data-slot="select"
      class={cn("min-w-0 text-sm", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SelectTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="select-trigger"
      data-state={K.useSelectContext().isOpen() ? "open" : "closed"}
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SelectValue<T>(
  props: ComponentProps<typeof K.Value<T, "span">>,
) {
  return (
    <K.Value
      data-slot="select-value"
      class={cn("min-w-0 truncate", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SelectContent(props: ComponentProps<typeof K.Content<"div">>) {
  return (
    <K.Portal>
      <K.Content
        data-slot="select-content"
        data-state={K.useSelectContext().isOpen() ? "open" : "closed"}
        class={cn(
          "z-50 origin-(--kb-select-content-transform-origin) max-h-[min(60dvh,24rem)] max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain rounded-card bg-card p-2 text-sm wrap-anywhere text-card-foreground shadow-card motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out-strong motion-safe:starting:scale-[.97] motion-safe:starting:opacity-0",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function SelectListbox<T>(
  props: ComponentProps<typeof K.Listbox<T, never, "ul">>,
) {
  return (
    <K.Listbox
      data-slot="select-listbox"
      class={cn("outline-none", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function SelectItem(props: ComponentProps<typeof K.Item<"li">>) {
  return (
    <K.Item
      data-slot="select-item"
      class={cn(
        "flex min-h-9 cursor-pointer items-center gap-2 rounded-option px-3 py-1.5 wrap-anywhere pointer-coarse:min-h-11 data-disabled:opacity-40 data-highlighted:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 data-selected:font-semibold",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function SelectItemLabel(
  props: ComponentProps<typeof K.ItemLabel<"div">>,
) {
  return (
    <K.ItemLabel
      data-slot="select-item-label"
      class={cn("min-w-0", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
