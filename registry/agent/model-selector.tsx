import type { ComponentProps } from "@solidjs/web"
import type { ModelOption } from "@solidual/core"
import type { ClassValue } from "clsx"
import { Check, ChevronDown } from "lucide"
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  Show,
} from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Command } from "~/registry/ui/command"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "~/registry/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemDescription,
  DropdownMenuItemLabel,
  DropdownMenuTrigger,
} from "~/registry/ui/dropdown-menu"
import { Icon } from "~/registry/ui/icon"

const defaults = {
  model: "Choose a model",
  effort: "Effort",
  search: "Search models",
  empty: "No models",
  error: "Could not change selection. Try again.",
}
type Change = (id: string) => void | Promise<void>
export type ModelSelectorProps = Omit<ComponentProps<"div">, "children"> & {
  models: ModelOption[]
  value: string
  onValueChange: Change
  effort?: string
  efforts?: ModelOption[]
  onEffortChange?: Change
  labels?: Partial<typeof defaults>
}
const levels = [
  { id: "low", name: "Low" },
  { id: "medium", name: "Medium" },
  { id: "high", name: "High" },
]
const quiet = "bg-transparent pointer-fine:enabled:hover:bg-muted"
export function ModelSelector(p: ModelSelectorProps) {
  const label = (key: keyof typeof defaults) => p.labels?.[key] ?? defaults[key]
  const [open, setOpen] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  const current = () => p.models.find((m) => m.id === p.value)
  const identity = createMemo(() =>
    JSON.stringify([
      p.id,
      p.value,
      p.effort,
      p.models.map((m) => m.id),
      p.efforts?.map((m) => m.id),
    ]),
  )
  let active: object | undefined
  createEffect(
    identity,
    () => {
      active = undefined
      setFailed(false)
      setBusy(false)
      setOpen(false)
    },
    { defer: true },
  )
  async function change(id: string, effort = false) {
    const action = effort ? p.onEffortChange : p.onValueChange
    if (active || !action) return
    const request = {}
    active = request
    setBusy(true)
    setFailed(false)
    try {
      await action(id)
      if (request === active) setOpen(false)
    } catch {
      if (request === active) setFailed(true)
    } finally {
      if (request === active) {
        active = undefined
        setBusy(false)
      }
    }
  }
  return (
    <div
      data-slot="model-selector"
      aria-busy={busy() ? "true" : "false"}
      class={cn(
        "flex min-w-0 flex-wrap items-center gap-2",
        p.class as ClassValue,
      )}
      {...omit(
        p,
        "class",
        "models",
        "value",
        "effort",
        "efforts",
        "onValueChange",
        "onEffortChange",
        "labels",
      )}
    >
      <Show
        when={p.models.length > 8}
        fallback={
          <Choice
            options={p.models}
            value={p.value}
            label={p.models.length ? label("model") : label("empty")}
            busy={busy()}
            choose={(id) => void change(id)}
          />
        }
      >
        <Dialog open={open()} onOpenChange={setOpen}>
          <DialogTrigger
            class={quiet}
            aria-label={`${label("model")}: ${current()?.name ?? p.value}`}
          >
            <span class="truncate">{current()?.name ?? label("model")}</span>
            <Icon icon={ChevronDown} />
          </DialogTrigger>
          <DialogContent>
            <DialogTitle class="mb-3">{label("model")}</DialogTitle>
            <Command
              options={p.models}
              value={p.value}
              placeholder={label("search")}
              emptyLabel={label("empty")}
              onSelect={(id) => void change(id)}
            />
            <div role="status" class="text-sm wrap-anywhere text-failure">
              {failed() && label("error")}
            </div>
          </DialogContent>
        </Dialog>
      </Show>
      <Show when={p.onEffortChange}>
        <Choice
          label={label("effort")}
          options={p.efforts ?? levels}
          value={p.effort}
          busy={busy()}
          choose={(id) => void change(id, true)}
        />
      </Show>
      <div role="status" class="text-sm wrap-anywhere text-failure">
        {!open() && failed() && label("error")}
      </div>
    </div>
  )
}
function Choice(p: {
  options: ModelOption[]
  value?: string
  label: string
  busy: boolean
  choose: (id: string) => void
}) {
  const selected = () => p.options.find((o) => o.id === p.value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        class={quiet}
        disabled={!p.options.length}
        aria-disabled={p.busy || !p.options.length ? "true" : "false"}
        aria-label={p.label + (selected() ? `: ${selected()?.name}` : "")}
      >
        <span class="truncate">{selected()?.name ?? p.label}</span>
        <Icon icon={ChevronDown} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <For each={p.options} keyed={(o) => o.id}>
          {(o) => (
            <DropdownMenuItem
              disabled={o().disabled || p.busy}
              textValue={o().name}
              aria-current={p.value === o().id ? "true" : undefined}
              class="aria-current:font-semibold"
              onSelect={() => p.choose(o().id)}
            >
              <DropdownMenuItemLabel>{o().name}</DropdownMenuItemLabel>
              <Show when={o().hint}>
                <DropdownMenuItemDescription>
                  {o().hint}
                </DropdownMenuItemDescription>
              </Show>
              <Show when={p.value === o().id}>
                <Icon icon={Check} />
              </Show>
            </DropdownMenuItem>
          )}
        </For>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
