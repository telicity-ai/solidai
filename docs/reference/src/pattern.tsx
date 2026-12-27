// Reference only. The shape every registry component follows. See docs/architecture.md.
import { createContext, createEffect, createSignal, createUniqueId, For, omit, Show, useContext, type Accessor, type Element } from "solid-js"
import { Dynamic, type ComponentProps } from "@solidjs/web"
import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"
import { Check, type IconNode } from "lucide"
import * as Collapsible from "@kobalte/core/collapsible"
import type { StepState } from "./core"

// Teach the merge about our own token names, or `rounded-card rounded-none` would keep both.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["option", "bubble", "card", "frame"],
      shadow: ["card", "control", "live", "focus"],
      animate: ["shimmer", "turn"],
      ease: ["out-strong"],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export function Icon(props: Omit<ComponentProps<"svg">, "children"> & { icon: IconNode }) {
  const rest = omit(props, "icon", "class")
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={cn("size-4 shrink-0", props.class as ClassValue)} {...rest}>
      <For each={props.icon}>{([tag, attrs]) => <Dynamic component={tag as "path"} {...attrs} />}</For>
    </svg>
  )
}

const LineContext = createContext<{ state: Accessor<StepState>; titleId: string }>()

export function TraceLine(props: ComponentProps<"div"> & { state?: StepState }) {
  const rest = omit(props, "class", "state", "children")
  const titleId = createUniqueId()
  return (
    <LineContext value={{ state: () => props.state ?? "done", titleId }}>
      <div data-slot="trace-line" data-state={props.state ?? "done"} class={cn("flex px-2 text-sm", props.class as ClassValue)} {...rest}>
        <Show when={props.state === "done"}><Icon icon={Check} /></Show>
        {props.children}
      </div>
    </LineContext>
  )
}
export function TraceTitle(props: { children: Element }) {
  const line = useContext(LineContext)
  return <span id={line.titleId} data-state={line.state()}>{props.children}</span>
}
/** The current time, ticking once a second and only while `active()` is true. */
export function createNow(active: Accessor<boolean>): Accessor<number> {
  const [now, setNow] = createSignal(Date.now())
  createEffect(active, (on) => {
    if (!on) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  })
  return now
}
export function Row(props: { open?: boolean; children: Element }) {
  return (
    <Collapsible.Root defaultOpen={props.open}>
      <Collapsible.Trigger class="group"><TraceLine state="done"><TraceTitle>Read 4 files</TraceTitle></TraceLine></Collapsible.Trigger>
      <Collapsible.Content>{props.children}</Collapsible.Content>
    </Collapsible.Root>
  )
}
