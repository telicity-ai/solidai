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
  const [failed, setFailed] = createSignal<File[]>()
  const [busy, setBusy] = createSignal(false)
  let locked: object | undefined
  createEffect(
    createMemo(() => p.id),
    () => {
      locked = undefined
      setBusy(false)
      setFailed(undefined)
    },
    { defer: true },
  )
  async function submit(batch: File[]) {
    if (locked || p.disabled || !batch.length) return
    const request = {}
    locked = request
    setBusy(true)
    try {
      await p.onFiles(batch)
      if (locked === request) setFailed(undefined)
    } catch {
      if (locked === request) setFailed(batch)
    } finally {
      if (locked === request) {
        locked = undefined
        setBusy(false)
      }
    }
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
      if (e.defaultPrevented || !e.clipboardData || p.disabled || locked) return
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
      aria-busy={busy() ? "true" : "false"}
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
        aria-disabled={busy() ? "true" : "false"}
        onClick={(e) => {
          if (!e.defaultPrevented && !locked) input.click()
        }}
      >
        <Icon icon={Paperclip} />
      </Button>
      <div role="status" class="text-sm wrap-anywhere text-failure">
        {failed() && (p.errorLabel ?? "Could not attach files.")}
      </div>
      <Show when={failed()}>
        {(batch) => (
          <Button
            type="button"
            variant="outline"
            class="pointer-coarse:min-h-11"
            disabled={p.disabled}
            aria-disabled={busy() ? "true" : "false"}
            onClick={(e) => {
              if (e.defaultPrevented) return
              input.parentElement?.querySelector("button")?.focus()
              void submit(batch())
            }}
          >
            {p.retryLabel ?? "Retry"}
          </Button>
        )}
      </Show>
    </div>
  )
}
