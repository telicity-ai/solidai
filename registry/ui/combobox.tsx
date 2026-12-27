import * as K from "@kobalte/core/combobox"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Combobox<T>(
  props: ComponentProps<typeof K.Root<T, never, "div">>,
) {
  return (
    <K.Root
      data-slot="combobox"
      class={cn("min-w-0 text-sm", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ComboboxTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="combobox-trigger"
      data-state={K.useComboboxContext().isOpen() ? "open" : "closed"}
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full px-2 disabled:opacity-40 pointer-coarse:min-h-11 pointer-coarse:min-w-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ComboboxControl<T>(
  props: ComponentProps<typeof K.Control<T, "div">>,
) {
  return (
    <K.Control
      data-slot="combobox-control"
      class={cn(
        "flex items-center gap-1 rounded-full bg-muted px-3 focus-within:outline-2 focus-within:outline-offset-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ComboboxInput(props: ComponentProps<typeof K.Input<"input">>) {
  return (
    <K.Input
      // Kobalte handles Enter on the delegated keydown even during composition.
      ref={[
        (el: HTMLInputElement) => {
          function guard(e: KeyboardEvent) {
            if (e.isComposing || e.keyCode === 229) e.stopPropagation()
          }
          el.addEventListener("keydown", guard, true)
          return () => el.removeEventListener("keydown", guard, true)
        },
        props.ref,
      ]}
      data-slot="combobox-input"
      data-state={K.useComboboxContext().isOpen() ? "open" : "closed"}
      class={cn(
        "min-h-9 min-w-0 flex-1 outline-none pointer-coarse:min-h-11 pointer-coarse:text-base",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "ref")}
    />
  )
}
export function ComboboxContent(
  props: ComponentProps<typeof K.Content<"div">>,
) {
  return (
    <K.Portal>
      <K.Content
        data-slot="combobox-content"
        data-state={K.useComboboxContext().isOpen() ? "open" : "closed"}
        class={cn(
          "z-50 origin-(--kb-combobox-content-transform-origin) max-h-[min(60dvh,24rem)] max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain rounded-card bg-card p-2 text-sm wrap-anywhere text-card-foreground shadow-card motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out-strong motion-safe:starting:scale-[.97] motion-safe:starting:opacity-0",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function ComboboxListbox<T>(
  props: ComponentProps<typeof K.Listbox<T, never, "ul">>,
) {
  return (
    <K.Listbox
      data-slot="combobox-listbox"
      class={cn("outline-none", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ComboboxItem(props: ComponentProps<typeof K.Item<"li">>) {
  return (
    <K.Item
      data-slot="combobox-item"
      class={cn(
        "flex min-h-9 cursor-pointer items-center gap-2 rounded-option px-3 py-1.5 wrap-anywhere pointer-coarse:min-h-11 data-disabled:opacity-40 data-highlighted:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 data-selected:font-semibold",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ComboboxItemLabel(
  props: ComponentProps<typeof K.ItemLabel<"div">>,
) {
  return (
    <K.ItemLabel
      data-slot="combobox-item-label"
      class={cn("min-w-0", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
