import * as K from "@kobalte/core/tabs"
import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
export function Tabs(props: ComponentProps<typeof K.Root<"div">>) {
  return (
    <K.Root
      data-slot="tabs"
      class={cn("min-w-0 text-sm", props.class as ClassValue)}
      {...omit(props, "class")}
    />
  )
}
export function TabsList(props: ComponentProps<typeof K.List<"div">>) {
  return (
    <K.List
      data-slot="tabs-list"
      class={cn(
        "inline-flex max-w-full gap-1 overflow-auto rounded-full bg-muted p-1",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function TabsTrigger(props: ComponentProps<typeof K.Trigger<"button">>) {
  return (
    <K.Trigger
      data-slot="tabs-trigger"
      data-state={
        K.useTabsContext().listState().selectedKey() === props.value
          ? "active"
          : "inactive"
      }
      class={cn(
        "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-secondary px-[13px] text-sm font-medium wrap-anywhere text-secondary-foreground disabled:opacity-40 pointer-fine:enabled:hover:bg-fill-strong pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground bg-transparent data-selected:bg-card data-selected:shadow-control focus-visible:-outline-offset-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function TabsContent(props: ComponentProps<typeof K.Content<"div">>) {
  return (
    <K.Content
      data-slot="tabs-content"
      data-state={
        K.useTabsContext().listState().selectedKey() === props.value
          ? "active"
          : "inactive"
      }
      class={cn(
        "mt-3 wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
