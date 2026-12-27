import * as K from "@kobalte/core/dropdown-menu"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export const DropdownMenu = K.Root
export function DropdownMenuTrigger(
  props: ComponentProps<typeof K.Trigger<"button">>,
) {
  return (
    <K.Trigger
      data-slot="dropdown-menu-trigger"
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function DropdownMenuContent(
  props: ComponentProps<typeof K.Content<"div">>,
) {
  return (
    <K.Portal>
      <K.Content
        data-slot="dropdown-menu-content"
        class={cn(
          "z-50 origin-(--kb-menu-content-transform-origin) max-h-[min(60dvh,24rem)] max-w-[calc(100vw-1rem)] overflow-auto overscroll-contain rounded-card bg-card p-2 text-sm wrap-anywhere text-card-foreground shadow-card motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out-strong motion-safe:starting:scale-[.97] motion-safe:starting:opacity-0 min-w-40",
          props.class as ClassValue,
        )}
        {...omit(props, "class")}
      />
    </K.Portal>
  )
}
export function DropdownMenuItem(props: ComponentProps<typeof K.Item<"div">>) {
  return (
    <K.Item
      data-slot="dropdown-menu-item"
      class={cn(
        "flex min-h-9 cursor-pointer items-center gap-2 rounded-option px-3 py-1.5 wrap-anywhere pointer-coarse:min-h-11 data-disabled:opacity-40 data-highlighted:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function DropdownMenuItemLabel(
  props: ComponentProps<typeof K.ItemLabel<"div">>,
) {
  return (
    <K.ItemLabel
      data-slot="dropdown-menu-item-label"
      class={cn("min-w-0 flex-1", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function DropdownMenuItemDescription(
  props: ComponentProps<typeof K.ItemDescription<"div">>,
) {
  return (
    <K.ItemDescription
      data-slot="dropdown-menu-item-description"
      class={cn("text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function DropdownMenuSeparator(
  props: ComponentProps<typeof K.Separator<"hr">>,
) {
  return (
    <K.Separator
      data-slot="dropdown-menu-separator"
      class={cn("my-1 border-border", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
