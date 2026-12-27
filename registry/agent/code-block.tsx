import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { Check, Copy } from "lucide"
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  onCleanup,
  Show,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type HighlightedLine = { content: string; muted?: boolean }[]
const text = (line: HighlightedLine) => line.map((t) => t.content).join("")
export type CodeBlockProps = ComponentProps<"div"> & {
  code: string
  lang?: string
  title?: string
  highlight?: (code: string, lang: string) => Promise<HighlightedLine[]>
  copyLabel?: string
  copiedLabel?: string
}
export function CodeBlock(props: CodeBlockProps) {
  return (
    <div
      data-slot="code-block"
      class={cn(
        "min-w-0 rounded-card bg-card text-card-foreground shadow-card",
        props.class as ClassValue,
      )}
      {...omit(
        props,
        "class",
        "code",
        "lang",
        "title",
        "highlight",
        "copyLabel",
        "copiedLabel",
        "children",
      )}
    >
      {props.children ?? (
        <>
          <CodeBlockHeader>
            <span class="min-w-0 flex-1 truncate">
              {props.title ?? props.lang ?? "Code"}
            </span>
            <CodeBlockCopyButton
              code={props.code}
              copyLabel={props.copyLabel}
              copiedLabel={props.copiedLabel}
            />
          </CodeBlockHeader>
          <CodeBlockContent
            code={props.code}
            lang={props.lang}
            highlight={props.highlight}
          />
        </>
      )}
    </div>
  )
}
export function CodeBlockHeader(props: ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-header"
      class={cn(
        "flex items-center gap-2 border-b border-border p-2.5 pl-[18px] font-mono text-[13px] leading-5 text-muted-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class")}
    />
  )
}
export function CodeBlockContent(
  props: ComponentProps<"pre"> &
    Pick<CodeBlockProps, "code" | "lang" | "highlight">,
) {
  const [painted, setPainted] = createSignal<HighlightedLine[]>()
  // Lines that did not change keep their color, so an append does not flash the whole block back to plain.
  const lines = createMemo(() => {
    const old = painted()
    return (
      old &&
      props.code
        .replaceAll("\r\n", "\n")
        .split("\n")
        .map((content, i) => {
          const line = old[i]
          return line && text(line) === content ? line : [{ content }]
        })
    )
  })
  createEffect(
    () => [props.code, props.lang, props.highlight] as const,
    ([code, lang, highlight]) => {
      if (!highlight || !lang) {
        setPainted(undefined)
        return
      }
      let current = true
      const timer = setTimeout(async () => {
        try {
          const result = await highlight(code, lang)
          if (
            current &&
            result.map(text).join("\n") === code.replaceAll("\r\n", "\n")
          )
            setPainted(result)
        } catch {
          /* Keep plain text when a grammar fails. */
        }
      }, 150)
      return () => {
        current = false
        clearTimeout(timer)
      }
    },
  )
  return (
    <pre
      data-slot="code-block-content"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll overflowing text.
      tabindex="0"
      class={cn(
        "overflow-x-auto p-[18px] font-mono text-[13px] leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        props.class as ClassValue,
      )}
      {...omit(props, "class", "code", "lang", "highlight")}
    >
      <code>
        <Show when={lines()} fallback={props.code}>
          <For each={lines()}>
            {(line, i) => (
              <>
                {i() ? "\n" : ""}
                <For each={line}>
                  {(token) => (
                    <span
                      class={token.muted ? "text-muted-foreground" : undefined}
                    >
                      {token.content}
                    </span>
                  )}
                </For>
              </>
            )}
          </For>
        </Show>
      </code>
    </pre>
  )
}
export function CodeBlockCopyButton(
  props: ComponentProps<typeof Button> &
    Pick<CodeBlockProps, "code" | "copyLabel" | "copiedLabel">,
) {
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempt = 0
  createEffect(
    () => props.code,
    () => {
      setCopied(false)
      attempt++
      clearTimeout(timer)
    },
  )
  onCleanup(() => {
    attempt++
    clearTimeout(timer)
  })
  async function copy() {
    const id = ++attempt
    const code = props.code
    setCopied(false)
    clearTimeout(timer)
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      return
    }
    if (id !== attempt || code !== props.code) return
    setCopied(true)
    timer = setTimeout(() => setCopied(false), 1600)
  }
  return (
    <>
      <Button
        data-slot="code-block-copy-button"
        data-state={copied() ? "copied" : "idle"}
        aria-label={props.copyLabel ?? "Copy code"}
        variant="ghost"
        size="icon"
        class={cn("text-muted-foreground", props.class as ClassValue)}
        {...omit(props, "class", "code", "copyLabel", "copiedLabel", "onClick")}
        onClick={(event) => {
          void copy()
          if (typeof props.onClick === "function") props.onClick(event)
        }}
      >
        <Icon icon={copied() ? Check : Copy} />
      </Button>
      <span role="status" class="sr-only">
        {copied() ? (props.copiedLabel ?? "Copied") : ""}
      </span>
    </>
  )
}
