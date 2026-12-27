import type { ComponentProps } from "@solidjs/web"
import * as S from "@solidual/primitives/message-scroller"
import type { ClassValue } from "clsx"
import { ArrowDown, ArrowUp } from "lucide"
import { type Element, For, omit, untrack } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"

export { MessageScrollerProvider } from "@solidual/primitives/message-scroller"

export function MessageScroller(
  props: ComponentProps<typeof S.MessageScroller>,
) {
  return (
    <S.MessageScroller
      class={cn(
        "relative min-w-0 h-80 has-[[data-slot=message-scroller-button][data-active=true]]:pb-12",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function MessageScrollerViewport(
  props: ComponentProps<typeof S.MessageScrollerViewport>,
) {
  return (
    <S.MessageScrollerViewport
      class={cn(
        "h-full overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "ref")}
      ref={props.ref}
    />
  )
}
type Content = ComponentProps<typeof S.MessageScrollerContent>
export function MessageScrollerContent<T extends { id: string }>(
  props: Omit<Content, "children"> &
    (
      | {
          messages: readonly T[]
          /** A new message that matches is brought into view, usually the person's own. */
          anchor?: (message: T) => boolean
          children: (message: () => T) => Element
        }
      | { messages?: never; anchor?: never; children?: Element }
    ),
) {
  const render = untrack(() =>
    props.messages !== undefined ? props.children : undefined,
  )
  return (
    <S.MessageScrollerContent
      class={cn("flex min-w-0 flex-col gap-3 p-1", props.class as ClassValue)}
      {...omit(props, "class", "messages", "anchor", "children", "ref")}
      ref={props.ref}
    >
      {typeof render === "function" ? (
        <For each={props.messages ?? []} keyed={(m) => m.id}>
          {(message) => (
            <MessageScrollerItem
              messageId={message().id}
              scrollAnchor={props.anchor?.(message())}
            >
              {render(message)}
            </MessageScrollerItem>
          )}
        </For>
      ) : (
        (props.children as Element)
      )}
    </S.MessageScrollerContent>
  )
}
export function MessageScrollerItem(
  props: ComponentProps<typeof S.MessageScrollerItem>,
) {
  return (
    <S.MessageScrollerItem
      class={cn(
        "min-w-0 wrap-anywhere [content-visibility:auto] [contain-intrinsic-size:auto_120px] p-1",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function MessageScrollerButton(
  props: ComponentProps<typeof S.MessageScrollerButton>,
) {
  return (
    <S.MessageScrollerButton
      class={cn(
        "absolute inset-x-0 bottom-2 mx-auto inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-[16px] bg-card px-[13px] text-sm font-medium text-card-foreground shadow-control after:absolute after:-inset-y-1.5 after:inset-x-0 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground data-[active=false]:hidden",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "children")}
    >
      <Icon icon={props.direction === "start" ? ArrowUp : ArrowDown} />
      {props.children ?? (props.direction === "start" ? "First" : "Latest")}
    </S.MessageScrollerButton>
  )
}
