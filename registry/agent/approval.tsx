import type { ComponentProps } from "@solidjs/web"
import type { StepRequest, StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import { Terminal, Undo2 } from "lucide"
import {
  createContext,
  createMemo,
  createSignal,
  type Element,
  For,
  omit,
  Show,
  useContext,
} from "solid-js"
import { StateIcon } from "~/registry/agent/state-icon"
import { cn } from "~/registry/lib/cn"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"

type Div = ComponentProps<"div">
const defaults = {
  waiting: "Sending…",
  queued: "Approved. Waiting for the other requests",
  running: "Running…",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
  denied: "You denied",
  unchanged: "Nothing was changed",
  approved: "You approved",
  automatic: "Approved automatically",
  error: "Could not send. Try again",
  approve: "Approve",
  deny: "Deny",
  again: "Ask again",
}
export type ApprovalProps = Omit<Div, "children"> & {
  state: StepState
  request?: StepRequest
  onRespond: (approved: boolean) => void | Promise<void>
  onAskAgain?: () => void
  labels?: Partial<typeof defaults>
  children: Element
}
function controller(p: ApprovalProps) {
  // Identity changes invalidate pending callbacks, including a second wait for the same id.
  const round = createMemo(() => p.request?.id)
  const waiting = createMemo(() => p.state === "waiting" && !p.request?.answer)
  const session = createMemo(() => ({ id: round(), waiting: waiting() }))
  const [failure, setFailure] = createSignal<ReturnType<typeof session>>()
  const [sent, setSent] = createSignal<ReturnType<typeof session>>()
  let lock: ReturnType<typeof session> | undefined
  const open = () => waiting() && sent() !== session()
  const label = (key: keyof typeof defaults) => p.labels?.[key] ?? defaults[key]
  async function respond(ok: boolean, button: HTMLElement) {
    const current = session()
    if (!open() || lock === current) return
    lock = current
    if (button.matches(":focus"))
      button
        .closest<HTMLElement>("[data-slot=approval]")
        ?.focus({ preventScroll: true })
    setFailure(undefined)
    setSent(current)
    try {
      await p.onRespond(ok)
    } catch {
      if (session() !== current) return
      lock = undefined
      setSent(undefined)
      setFailure(current)
    }
  }
  return {
    open,
    label,
    respond,
    error: () => failure() === session(),
    state: () => p.state,
    special: () =>
      p.state === "queued" ||
      p.request?.answer === "denied" ||
      p.state === "waiting",
  }
}
const Card = createContext<ReturnType<typeof controller>>()
const swap =
  "min-w-0 transition-[opacity,scale,filter] motion-safe:[&[inert]]:blur-[2px] duration-200 ease-out-strong [&[inert]]:pointer-events-none [&[inert]]:select-none [&[inert]]:opacity-0 motion-safe:[&[inert]]:scale-[.98]"
const top = "col-span-full row-start-1 flex items-center gap-2 font-medium"
export function Approval(p: ApprovalProps) {
  const c = controller(p)
  const denied = () => p.request?.answer === "denied"
  const status = () => (denied() ? "denied" : p.state)
  const detail = () =>
    denied()
      ? "unchanged"
      : p.request?.automatic
        ? "automatic"
        : p.request?.answer === "approved" && p.state !== "queued"
          ? "approved"
          : undefined
  return (
    <Card value={c}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useSemanticElements: delegates clicks from native buttons and receives focus after activation */}
      <div
        data-slot="approval"
        data-state={p.state}
        role="group"
        tabindex={-1}
        class={cn(
          "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 rounded-card bg-card p-4 text-sm text-card-foreground wrap-anywhere shadow-card transition-shadow duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
          c.open() && "shadow-live",
          p.class as ClassValue,
        )}
        {...omit(
          p,
          "class",
          "state",
          "request",
          "children",
          "onRespond",
          "onAskAgain",
          "labels",
          "onClick",
        )}
        onClick={(e) => {
          const handler = p.onClick
          if (typeof handler === "function") handler(e)
          else if (handler) handler[0](handler[1] as never, e)
          if (
            e.defaultPrevented ||
            !(e.target instanceof HTMLElement || e.target instanceof SVGElement)
          )
            return
          const button = e.target.closest<HTMLButtonElement>(
            "button[data-response]",
          )
          if (
            !button ||
            button.disabled ||
            button.closest("[data-slot=approval]") !== e.currentTarget
          )
            return
          if (button.dataset.response === "again") {
            e.currentTarget.focus({ preventScroll: true })
            p.onAskAgain?.()
          } else void c.respond(button.dataset.response === "approve", button)
        }}
      >
        {p.children}
        <Actions fallback />
        <div
          role="alert"
          inert={!c.error()}
          class={cn(swap, "col-start-1 row-start-3 text-failure")}
        >
          {c.label("error")}
        </div>
        <div
          inert={c.open()}
          role="status"
          class={cn(
            swap,
            top,
            "items-start font-normal",
            p.state === "failed" && "text-failure",
            !c.special() && "[[data-slot=approval-result]~&]:invisible",
          )}
        >
          <StateIcon
            state={p.state === "waiting" ? "running" : p.state}
            class="mt-0.5"
          />
          <Stack
            values={[
              "waiting",
              "running",
              "done",
              "failed",
              "stopped",
              "denied",
              "queued",
            ]}
            active={status()}
          />
        </div>
        <div
          inert={c.open()}
          class={cn(
            swap,
            "col-span-full row-start-3 flex flex-wrap items-center gap-2 text-muted-foreground",
          )}
        >
          <Stack
            values={["unchanged", "approved", "automatic"]}
            active={detail()}
          />
          <Show when={p.onAskAgain}>
            <Button
              type="button"
              class="ml-auto [&[inert]]:invisible"
              inert={!denied()}
              disabled={!denied()}
              variant="outline"
              data-response="again"
            >
              <Icon icon={Undo2} />
              {c.label("again")}
            </Button>
          </Show>
        </div>
      </div>
    </Card>
  )
}
// Reserve the longest translation even at narrow widths.
function Stack(p: {
  values: (keyof typeof defaults)[]
  active?: keyof typeof defaults
}) {
  const c = useContext(Card)
  return (
    <span class="grid min-w-0">
      <For each={p.values}>
        {(key) => (
          <span
            class="col-start-1 row-start-1 [&[inert]]:invisible"
            inert={key !== p.active}
          >
            {c.label(key)}
          </span>
        )}
      </For>
    </span>
  )
}
export function ApprovalTitle(p: Div) {
  const c = useContext(Card)
  return (
    <div
      data-slot="approval-title"
      inert={!c.open()}
      role="status"
      class={cn(swap, top, p.class as ClassValue)}
      {...omit(p, "class", "children")}
    >
      <Icon icon={Terminal} />
      <span>{p.children}</span>
    </div>
  )
}
export function ApprovalPreview(
  p: Omit<Div, "children"> & { children: string },
) {
  const unusual = createMemo(() =>
    /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\p{Zl}\p{Zp}]|^\s|\s$/u.test(
      p.children,
    ),
  )
  return (
    <div
      data-slot="approval-preview"
      class={cn(
        "col-span-full row-start-2 min-w-0 rounded-[10px] bg-muted px-3 py-[9px] font-mono [font-feature-settings:'liga'_0,'calt'_0] text-[13px] leading-5 whitespace-break-spaces [font-variant-ligatures:none]",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "children")}
    >
      <bdi dir="ltr">{p.children}</bdi>
      <Show when={unusual()}>
        <div class="mt-2 border-t border-border pt-2">
          Escaped command (JSON)
          <br />
          {JSON.stringify(p.children).replace(
            /[^ -~]/g,
            (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`,
          )}
        </div>
      </Show>
    </div>
  )
}
export function ApprovalNote(p: Div) {
  const c = useContext(Card)
  return (
    <div
      data-slot="approval-note"
      inert={!c.open() || c.error()}
      class={cn(
        swap,
        "col-start-1 row-start-3 text-muted-foreground",
        p.class as ClassValue,
      )}
      {...omit(p, "class")}
    />
  )
}
export function ApprovalActions(p: Div) {
  return <Actions {...p} />
}
function Actions(p: Div & { fallback?: boolean }) {
  const c = useContext(Card)
  return (
    <div
      data-slot={p.fallback ? "approval-default" : "approval-actions"}
      inert={!c.open()}
      class={cn(
        swap,
        "col-start-2 row-start-3 flex gap-2",
        p.fallback && "[[data-slot=approval-actions]~&]:hidden",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "children", "fallback")}
    >
      {p.children ?? (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={!c.open()}
            data-response="deny"
          >
            {c.label("deny")}
          </Button>
          <Button type="button" disabled={!c.open()} data-response="approve">
            {c.label("approve")}
          </Button>
        </>
      )}
    </div>
  )
}
export function ApprovalResult(
  p: Omit<Div, "title"> & { title?: string; note?: string },
) {
  const c = useContext(Card)
  return (
    <div
      data-slot="approval-result"
      role="status"
      inert={c.open() || c.special()}
      class={cn(
        swap,
        top,
        "items-start self-stretch font-normal",
        c.state() === "failed" && "text-failure",
        p.class as ClassValue,
      )}
      {...omit(p, "class", "title", "note", "children")}
    >
      <StateIcon state={c.state()} class="mt-0.5" />
      <div>
        {p.title || c.label(c.state())}
        <Show when={p.note}>
          <span class="font-normal text-muted-foreground"> · {p.note}</span>
        </Show>
        {p.children}
      </div>
    </div>
  )
}
