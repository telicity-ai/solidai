import { isSettled, type StepState } from "@solidual/core"
import { createMemo, createSignal, For, omit, onSettled, Show } from "solid-js"
import {
  TraceContent,
  TraceHeader,
  TraceItem,
  type TraceItemProps,
} from "~/registry/agent/trace"
import { type Line, parseAnsi } from "~/registry/lib/ansi"
import { stickToBottom } from "~/registry/lib/stick-to-bottom"
import { Button } from "~/registry/ui/button"
export type TerminalProps = Omit<TraceItemProps, "children"> & {
  command: string
  output: string
  state: StepState
  exitCode?: number
  cwd?: string
  label?: string
  earlierLabel?: string
}
const colors = [
  "text-[light-dark(#222222,#d4d4d4)]",
  "text-[light-dark(#b91c1c,#fca5a5)]",
  "text-[light-dark(#166534,#86efac)]",
  "text-[light-dark(#854d0e,#fde047)]",
  "text-[light-dark(#1d4ed8,#93c5fd)]",
  "text-[light-dark(#86198f,#f0abfc)]",
  "text-[light-dark(#155e75,#67e8f9)]",
  "text-[light-dark(#525252,#f5f5f5)]",
]
function Runs(props: { line: Line }) {
  return (
    <For each={props.line} keyed={false}>
      {(run) => (
        <span
          class={[
            run().color === undefined ? undefined : colors[run().color ?? 0],
            { "font-bold": run().bold },
          ]}
        >
          {run().text}
        </span>
      )}
    </For>
  )
}
export function Terminal(props: TerminalProps) {
  let view!: HTMLDivElement
  onSettled(() => stickToBottom(view))
  const [all, setAll] = createSignal(false)
  let source = "",
    parsed = parseAnsi("")
  const output = createMemo(() => {
    const next = props.output
    const append = next.startsWith(source) && !(all() && parsed.hidden)
    parsed = parseAnsi(
      append ? next.slice(source.length) : next,
      append ? parsed : undefined,
      all() ? Infinity : 1000,
    )
    source = next
    return parsed
  })
  const label = () =>
    props.label ??
    (props.state === "failed" && props.exitCode != null
      ? `Exited with ${props.exitCode}`
      : {
          queued: "Queued",
          running: "Running",
          waiting: "Waiting for you",
          done: "Done",
          failed: "Failed",
          stopped: "Stopped",
        }[props.state])
  return (
    <TraceItem
      data-slot="terminal"
      defaultOpen={true}
      {...omit(
        props,
        "command",
        "output",
        "cwd",
        "exitCode",
        "label",
        "earlierLabel",
      )}
    >
      <TraceHeader expandable={!!(props.output || props.cwd)}>
        {label()} · {props.command}
      </TraceHeader>
      <TraceContent class="pl-0 before:hidden">
        <Show when={props.cwd}>
          <div class="font-mono text-[13px]">{props.cwd}</div>
        </Show>
        <Show when={output().hidden}>
          <Button
            variant="ghost"
            onClick={() => {
              view.scrollTop = 0
              view.dispatchEvent(new Event("scroll"))
              view.focus()
              setAll(true)
            }}
          >
            {props.earlierLabel ?? "Show earlier output"}
          </Button>
        </Show>
        <div
          hidden={!props.output}
          ref={view}
          role="log"
          aria-label={props.command || "Output"}
          aria-live="off"
          aria-busy={isSettled(props.state) ? "false" : "true"}
          tabindex={props.output ? 0 : undefined}
          class="max-h-64 overflow-auto whitespace-pre font-mono text-[13px] leading-5 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <div>
            <For each={output().lines}>
              {(line) => (
                <span data-slot="terminal-line">
                  <Runs line={line} />
                  {"\n"}
                </span>
              )}
            </For>
            <Runs line={output().tail} />
          </div>
        </div>
      </TraceContent>
      <span role="status" class="sr-only">
        {isSettled(props.state) ? `${props.command}: ${label()}` : ""}
      </span>
    </TraceItem>
  )
}
