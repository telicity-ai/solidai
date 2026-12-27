import type { ComponentProps } from "@solidjs/web"
import { safeHref } from "@solidual/markdown"
import type { ClassValue } from "clsx"
import { ExternalLink, RefreshCw, X } from "lucide"
import { createMemo, createSignal, omit, onSettled, Show } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type WebPreviewProps = Omit<
  ComponentProps<"div">,
  "children" | "title" | "onClose"
> & {
  url: string
  title?: string
  sandbox?: string
  onNavigate?: (url: string) => void | Promise<void>
  onReload?: () => void
  onClose?: () => void
}
function address(
  value: string,
): { url: URL; error?: never } | { error: string; url?: never } {
  const invalid = { error: "Enter an absolute HTTP or HTTPS URL." }
  if (!/^https?:\/\/[^/?#]/i.test(value) || /[\\\s\p{Cc}\p{Cf}]/u.test(value))
    return invalid
  try {
    const url = new URL(value)
    if (url.username || url.password || /^https?:\/\/[^/?#]*@/i.test(value))
      return { error: "Remove credentials from the URL." }
    if (!safeHref(url.href)) return invalid
    return { url }
  } catch {
    return invalid
  }
}
export function WebPreview(p: WebPreviewProps) {
  const [origin, setOrigin] = createSignal<string>()
  onSettled(() => {
    setOrigin(window.location.origin)
  })
  const [generation, reload] = createSignal(0)
  // Compare the text first, so an owner update with the same URL keeps the page.
  const source = createMemo(() => p.url)
  const target = createMemo(() => address(source()))
  const sandbox = createMemo(() =>
    [
      ...new Set(
        (p.sandbox ?? "allow-scripts allow-forms")
          .toLowerCase()
          .split(/[ \t\n\f\r]+/)
          .filter(Boolean),
      ),
    ].join(" "),
  )
  const privileged = () =>
    sandbox().split(" ").includes("allow-scripts") &&
    sandbox().split(" ").includes("allow-same-origin")
  const refused = () => privileged() && target().url?.origin === origin()
  // Bind the sandbox and URL together. Never relax a live frame's policy.
  const frame = createMemo(() => {
    const url = target().url
    if (!url || (privileged() && (!origin() || refused()))) return
    return { src: url.href, sandbox: sandbox(), generation: generation() }
  })
  const session = createMemo(() => ({ url: source() }))
  return (
    <div
      data-slot="web-preview"
      class={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-card bg-card text-sm text-card-foreground wrap-anywhere shadow-card",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "url",
        "title",
        "sandbox",
        "onNavigate",
        "onReload",
        "onClose",
        "class",
      )}
    >
      <div class="flex items-center gap-1 border-b border-border px-2 py-2">
        <Button
          size="icon"
          variant="ghost"
          class="shrink-0"
          aria-label="Reload"
          disabled={!frame()}
          onClick={(e) => {
            if (e.defaultPrevented || !frame()) return
            reload((n) => n + 1)
            p.onReload?.()
          }}
        >
          <Icon icon={RefreshCw} />
        </Button>
        <Show
          when={p.onNavigate}
          fallback={
            <bdi dir="ltr" class="min-w-0 flex-1 text-muted-foreground">
              {target().url?.href ?? "Invalid address"}
            </bdi>
          }
        >
          <Show keyed when={session()}>
            {(source) => (
              <Address
                initial={address(source.url).url?.href ?? ""}
                navigate={p.onNavigate}
              />
            )}
          </Show>
        </Show>
        <Show when={target().url}>
          {(url) => (
            <a
              href={url().href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in new tab"
              class="grid size-8 shrink-0 place-items-center rounded-full focus-visible:outline-2 pointer-coarse:size-11 pointer-fine:hover:bg-muted"
            >
              <Icon icon={ExternalLink} />
            </a>
          )}
        </Show>
        <Show when={p.onClose}>
          <Button
            size="icon"
            variant="ghost"
            class="shrink-0"
            aria-label="Close"
            onClick={() => p.onClose?.()}
          >
            <Icon icon={X} />
          </Button>
        </Show>
      </div>
      <Show
        when={
          target().error ||
          (refused() &&
            "Serve this page from a different origin to use this sandbox.")
        }
      >
        {(message) => (
          <p class="p-4" role="alert">
            {message()}
          </p>
        )}
      </Show>
      <Show keyed when={frame()}>
        {(config) => (
          <iframe
            class="block min-h-40 w-full flex-1"
            title={p.title || "Web preview"}
            sandbox={config.sandbox}
            referrerpolicy="no-referrer"
            src={config.src}
          />
        )}
      </Show>
    </div>
  )
}
function Address(p: {
  initial: string
  navigate: WebPreviewProps["onNavigate"]
}) {
  const [draft, write] = createSignal(() => p.initial),
    [error, fail] = createSignal(""),
    [pending, setPending] = createSignal(false)
  let locked = false
  async function submit() {
    if (locked) return
    const result = address(draft())
    if (!result.url) {
      fail(result.error)
      return
    }
    locked = true
    setPending(true)
    fail("")
    try {
      await p.navigate?.(result.url.href)
    } catch {
      fail("Could not navigate. Try again.")
    } finally {
      locked = false
      setPending(false)
    }
  }
  return (
    <div class="min-w-0 flex-1">
      <input
        type="text"
        dir="ltr"
        aria-label="Address"
        class="min-h-8 w-full rounded-option px-1 focus-visible:outline-2 pointer-coarse:min-h-11 pointer-coarse:text-base"
        value={draft()}
        readonly={pending()}
        onInput={(e) => {
          write(e.currentTarget.value)
          fail("")
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.isComposing || e.defaultPrevented) return
          e.preventDefault()
          void submit()
        }}
      />
      <Show when={error()}>
        <span role="alert" class="text-failure">
          {error()}
        </span>
      </Show>
    </div>
  )
}
