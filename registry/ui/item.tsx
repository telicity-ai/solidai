import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Item(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item"
      class={cn(
        "flex items-center gap-2 text-sm text-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ItemGroup(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-group"
      class={cn("grid gap-3", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemMedia(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-media"
      class={cn("shrink-0", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemContent(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      class={cn("min-w-0 flex-1 wrap-anywhere", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemTitle(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      class={cn("font-medium", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemDescription(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-description"
      class={cn("text-muted-foreground", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemActions(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      class={cn("flex shrink-0 items-center gap-2", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function ItemHeader(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      class={cn(
        "flex w-full items-center justify-between",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ItemFooter(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      class={cn(
        "flex w-full items-center justify-between",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function ItemSeparator(props: ComponentProps<"hr">) {
  return (
    <hr
      data-slot="item-separator"
      class={cn("border-border", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
