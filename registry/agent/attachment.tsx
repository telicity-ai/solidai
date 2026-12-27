import type { ComponentProps } from "@solidjs/web"
import type { Attachment as FileInfo } from "@solidual/core"
import { safeHref } from "@solidual/markdown"
import type { ClassValue } from "clsx"
import { FileText, X } from "lucide"
import { createEffect, createMemo, createSignal, omit, Show } from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

const defaults = {
  ready: "Ready",
  uploading: "Uploading",
  failed: "Failed",
  remove: "Remove",
  retry: "Retry",
  error: "Could not update. Try again.",
}
function fileSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`
  const power = bytes < 999_500 ? 1 : bytes < 999_500_000 ? 2 : 3
  const value = bytes / 1000 ** power
  return `${value < 10 ? Number(value.toFixed(1)) : Math.round(value)} ${["KB", "MB", "GB"][power - 1]}`
}
type Action = (id: string) => void | Promise<void>
export type AttachmentProps = Omit<ComponentProps<"div">, "children"> & {
  attachment: FileInfo
  file?: File
  onRemove?: Action
  onRetry?: Action
  labels?: Partial<typeof defaults>
}
export function Attachment(p: AttachmentProps) {
  const a = () => p.attachment
  const [local, setLocal] = createSignal<string>()
  const [failed, setFailed] = createSignal(false)
  const [broken, setBroken] = createSignal<string>()
  const [busy, setBusy] = createSignal(false)
  const id = createMemo(() => a().id)
  let active: object | undefined
  createEffect(
    id,
    () => {
      active = undefined
      setBusy(false)
      setFailed(false)
    },
    { defer: true },
  )
  createEffect(
    createMemo(() => p.file),
    (file) => {
      if (!file?.type.startsWith("image/")) {
        setLocal(undefined)
        return
      }
      const url = URL.createObjectURL(file)
      setLocal(url)
      return () => URL.revokeObjectURL(url)
    },
  )
  const src = () => {
    const url =
      local() ??
      (a().mediaType?.startsWith("image/")
        ? safeHref(a().url ?? "")
        : undefined)
    return url === broken() ? undefined : url
  }
  const label = (name: keyof typeof defaults) =>
    p.labels?.[name] ?? defaults[name]
  const suffix = createMemo(() => Array.from(a().name).slice(-9).join(""))
  const progress = () =>
    Number.isFinite(a().progress)
      ? Math.round(Math.min(1, Math.max(0, a().progress ?? 0)) * 100)
      : undefined
  async function act(action: Action | undefined, button: HTMLElement) {
    if (!action || active) return
    const request = {}
    active = request
    setFailed(false)
    setBusy(true)
    if (document.activeElement === button)
      button.closest<HTMLElement>("[data-slot=attachment]")?.focus()
    try {
      await action(id())
    } catch {
      if (active === request) setFailed(true)
    } finally {
      if (active === request) {
        active = undefined
        setBusy(false)
      }
    }
  }
  return (
    <div
      data-slot="attachment"
      data-state={a().state}
      tabindex="-1"
      aria-busy={busy() ? "true" : "false"}
      class={cn(
        "flex min-w-0 flex-wrap items-center gap-2 rounded-option bg-muted p-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "attachment",
        "file",
        "onRemove",
        "onRetry",
        "labels",
        "class",
      )}
    >
      <Show when={src()} fallback={<Icon icon={FileText} />}>
        {(url) => (
          <img
            src={url()}
            alt=""
            onError={() => setBroken(src())}
            referrerpolicy="no-referrer"
            width="40"
            height="40"
            class="size-10 shrink-0 rounded-option object-cover"
          />
        )}
      </Show>
      <div class="min-w-[min(100%,7rem)] flex-1">
        <div class="flex font-medium" title={a().name}>
          <span class="truncate">{a().name.slice(0, -suffix().length)}</span>
          <span class="shrink-0">{suffix()}</span>
        </div>
        <div class="flex flex-wrap items-center gap-x-1 text-[13px] wrap-anywhere text-foreground/80">
          {a().size !== undefined && (
            <span>
              {fileSize(a().size ?? 0)}
              {a().state !== "ready" && " ·"}
            </span>
          )}
          <div
            role="status"
            class={cn(
              "flex flex-wrap items-center gap-x-1",
              a().state === "ready" &&
                a().size !== undefined &&
                !failed() &&
                "sr-only",
            )}
          >
            <Show when={a().state === "uploading" && progress() === undefined}>
              <StateIcon state="running" />
            </Show>
            <span class={a().state === "failed" ? "text-failure" : undefined}>
              {label(a().state)}
              {a().state === "failed" && a().error ? ` · ${a().error}` : ""}
            </span>
            {failed() && <span class="text-failure">{label("error")}</span>}
          </div>
          {/* Outside the status, so a screen reader does not hear every percent. */}
          <Show when={a().state === "uploading" && progress() !== undefined}>
            <span
              role="progressbar"
              aria-label={a().name}
              aria-valuenow={progress()}
              class="tabular-nums"
            >
              {progress()}%
            </span>
          </Show>
        </div>
      </div>
      <Show when={p.onRetry && a().state === "failed"}>
        <Button
          type="button"
          variant="outline"
          aria-disabled={busy() ? "true" : "false"}
          class="pointer-coarse:min-h-11"
          onClick={(e) => {
            if (!e.defaultPrevented) void act(p.onRetry, e.currentTarget)
          }}
        >
          {label("retry")}
        </Button>
      </Show>
      <Show when={p.onRemove}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="pointer-coarse:size-11"
          aria-label={`${label("remove")} ${a().name}`}
          aria-disabled={busy() ? "true" : "false"}
          onClick={(e) => {
            if (!e.defaultPrevented) void act(p.onRemove, e.currentTarget)
          }}
        >
          <Icon icon={X} />
        </Button>
      </Show>
    </div>
  )
}
