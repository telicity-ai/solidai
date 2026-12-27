import type { ComponentProps } from "@solidjs/web"
import { Markdown } from "@solidual/markdown"
import type { ClassValue } from "clsx"
import { createEffect, omit, untrack } from "solid-js"
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
} from "~/registry/agent/code-block"
import { cn } from "~/registry/lib/cn"

function Fence(props: { code: string; lang: string | undefined }) {
  // Read the current snapshot on click without resetting the acknowledgement on every token.
  const snapshot = {
    get code() {
      return untrack(() => props.code)
    },
  }
  return (
    <CodeBlock code={props.code}>
      <CodeBlockHeader>
        <span class="min-w-0 flex-1 truncate">{props.lang ?? "Code"}</span>
        <CodeBlockCopyButton {...snapshot} />
      </CodeBlockHeader>
      <CodeBlockContent code={props.code} />
    </CodeBlock>
  )
}

export type StreamTextProps = Omit<ComponentProps<"div">, "children"> & {
  text: string
  streaming?: boolean
}
export function StreamText(props: StreamTextProps) {
  let root!: HTMLDivElement
  createEffect(
    () => [props.streaming, props.text] as const,
    ([streaming]) => {
      if (!streaming) return
      // The last leaf may be several levels inside a list, quote or scroll container.
      let end: Element = root
      while (
        end.lastElementChild?.matches(
          "div, pre, ul, ol, li, blockquote, p, h1,h2,h3,h4,h5,h6,table,thead,tbody,tr,th,td,pre > code",
        )
      ) {
        end = end.lastElementChild
      }
      const cursor = document.createElement("span")
      cursor.dataset.slot = "stream-text-cursor"
      cursor.setAttribute("aria-hidden", "true")
      cursor.className =
        "absolute mt-[3px] h-[15px] w-[7px] select-none rounded-[2px] bg-current pointer-events-none"
      end.append(cursor)
      return () => cursor.remove()
    },
  )
  return (
    <div
      data-slot="stream-text"
      aria-busy={props.streaming ? "true" : "false"}
      class={cn(
        "min-h-5 min-w-0 space-y-3 pr-2 text-sm leading-5 wrap-anywhere [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-5 [&_li+li]:mt-1 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_a]:underline [&_a]:underline-offset-2 [&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&_:is(h1,h2)]:text-base [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:text-[13px] [&_pre]:relative [&_[data-slot=table]]:relative [&_[data-slot=table]]:overflow-x-auto [&_table]:w-full [&_table]:text-left [&_table]:whitespace-nowrap [&_:is(td,th)]:border-b [&_:is(td,th)]:border-border [&_:is(td,th)]:px-3 [&_:is(td,th)]:py-2",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "text", "streaming", "ref")}
      ref={[
        (el) => {
          root = el
        },
        props.ref,
      ]}
    >
      <Markdown text={props.text} code={Fence} />
    </div>
  )
}
