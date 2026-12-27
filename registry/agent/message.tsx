import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"

type Div = ComponentProps<"div">
export type MessageProps = Div & {
  from: "user" | "assistant"
  senderLabel?: string
}
export function Message(props: MessageProps) {
  return (
    <div
      data-slot="message"
      data-from={props.from}
      class={cn(
        "group/message min-w-0 text-sm leading-5 wrap-anywhere",
        props.class as ClassValue,
      )}
      {...omit(props, "from", "senderLabel", "class", "children")}
    >
      <span class="sr-only">
        {props.senderLabel ??
          (props.from === "user" ? "You said" : "Agent said")}{" "}
      </span>
      {props.children}
    </div>
  )
}
export function MessageContent(props: Div) {
  return (
    <div
      data-slot="message-content"
      class={cn(
        "min-w-0 group-data-[from=user]/message:ml-auto group-data-[from=user]/message:w-fit group-data-[from=user]/message:max-w-[85%] group-data-[from=user]/message:rounded-bubble group-data-[from=user]/message:bg-muted group-data-[from=user]/message:px-3.5 group-data-[from=user]/message:py-2 group-data-[from=user]/message:whitespace-pre-wrap",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function MessageActions(props: Div) {
  return (
    <div
      data-slot="message-actions"
      class={cn(
        "mt-2 flex flex-wrap items-center gap-2 text-muted-foreground group-data-[from=user]/message:justify-end pointer-fine:opacity-0 group-hover/message:opacity-100 group-focus-within/message:opacity-100 motion-safe:transition-opacity",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
