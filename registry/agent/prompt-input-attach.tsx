import type { ComponentProps } from "@solidjs/web"
import type { ClassValue } from "clsx"
import { Paperclip } from "lucide"
import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  onSettled,
  Show,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

export type PromptInputAttachProps = Omit<ComponentProps<"div">, "children"> & {
  onFiles: (files: File[]) => void | Promise<void>
  accept?: string
  disabled?: boolean
  label?: string
  errorLabel?: string
  retryLabel?: string
}
function files(data: DataTransfer) {
  const items = Array.from(data.items).filter((i) => i.kind === "file")
  if (!items.length) return Array.from(data.files)
  return items.flatMap((item) => {
    if (item.webkitGetAsEntry?.()?.isDirectory) return []
    const file = item.getAsFile()
    return file ? [file] : []
  })
}
export function PromptInputAttach(p: PromptInputAttachProps) {
  let input!: HTMLInputElement
  const [failed, setFailed] = createSignal<File[]>([])
  const [pending, setPending] = createSignal(0)
  // Each pick, drop or paste is its own batch. A slow upload never blocks the next one.
  let session = {},
    lost: File[] = []
  function keep(files: File[]) {
    lost = files
    setFailed(files)
  }
  createEffect(
    createMemo(() => p.id),
    () => {
      session = {}
      keep([])
      setPending(0)
    },
    { defer: true },
  )
  async function submit(batch: File[]) {
    if (p.disabled || !batch.length) return
    const owner = session
    setPending((n) => n + 1)
    try {
      await p.onFiles(batch)
    } catch {
      if (owner === session) keep([...lost, ...batch])
    } finally {
      if (owner === session) setPending((n) => n - 1)
    }
  }
  function retry() {
    const batch = lost
    if (p.disabled || !batch.length) return
    keep([])
    input.parentElement?.querySelector("button")?.focus()
    void submit(batch)
  }
  onSettled(() => {
    const area = input.form ?? input.parentElement
    if (!area) return
    function drag(e: DragEvent) {
      if (e.defaultPrevented || !e.dataTransfer?.types.includes("Files")) return
      e.preventDefault()
      if (e.type === "drop") void submit(files(e.dataTransfer))
    }
    function paste(e: ClipboardEvent) {
      if (e.defaultPrevented || !e.clipboardData || p.disabled) return
      // Word and Excel copy a picture of the text beside the text itself.
      const { types } = e.clipboardData
      if (types.includes("text/plain") && types.includes("text/html")) return
      const batch = files(e.clipboardData)
      if (!batch.length) return
      e.preventDefault()
      void submit(batch)
    }
    area.addEventListener("dragover", drag)
    area.addEventListener("drop", drag)
    area.addEventListener("paste", paste)
    return () => {
      area.removeEventListener("dragover", drag)
      area.removeEventListener("drop", drag)
      area.removeEventListener("paste", paste)
    }
  })
  return (
    <div
      data-slot="prompt-input-attach"
      aria-busy={pending() ? "true" : "false"}
      class={cn(
        "inline-flex max-w-full flex-wrap items-center gap-2",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "onFiles",
        "accept",
        "disabled",
        "label",
        "errorLabel",
        "retryLabel",
      )}
    >
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept={p.accept}
        disabled={p.disabled}
        onChange={(e) => {
          const batch = Array.from(e.currentTarget.files ?? [])
          e.currentTarget.value = ""
          void submit(batch)
        }}
      />
      <Button
        type="button"
        size="icon"
        class="pointer-coarse:size-11"
        aria-label={p.label ?? "Attach files"}
        disabled={p.disabled}
        onClick={(e) => {
          if (!e.defaultPrevented) input.click()
        }}
      >
        <Icon icon={Paperclip} />
      </Button>
      <div role="status" class="text-sm wrap-anywhere text-failure">
        {failed().length > 0 && (p.errorLabel ?? "Could not attach files.")}
      </div>
      <Show when={failed().length}>
        <Button
          type="button"
          variant="outline"
          class="pointer-coarse:min-h-11"
          disabled={p.disabled}
          onClick={(e) => {
            if (!e.defaultPrevented) retry()
          }}
        >
          {p.retryLabel ?? "Retry"}
        </Button>
      </Show>
    </div>
  )
}
