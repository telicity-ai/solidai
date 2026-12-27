import { render } from "@solidjs/web"
import type { Step, StepState } from "@solidual/core"
import { createSignal, type Element, For, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { Reasoning } from "./reasoning"
import { StateIcon } from "./state-icon"
import { Subagent } from "./subagent"
import { Tool } from "./tool"
import { Trace, TraceContent, TraceItem, TraceTrigger } from "./trace"

const host = document.createElement("div")
let dispose: () => void
function mount(fn: () => Element) {
  document.body.append(host)
  dispose = render(fn, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  vi.unstubAllGlobals()
})
const step: Step = {
  id: "a",
  title: "Checking",
  state: "running",
  kind: "tool",
}
const button = () => host.querySelector("button")
const expanded = () => button()?.getAttribute("aria-expanded")
test("mounts a renderer once per id and updates fresh step objects", () => {
  const [steps, set] = createSignal([step])
  let mounts = 0
  function Custom(props: { step: Step }) {
    mounts++
    return <Tool step={props.step} />
  }
  mount(() => (
    <Trace steps={steps()} renderStep={(s) => <Custom step={s()} />} />
  ))
  const row = host.querySelector("[data-slot=tool]")
  expect(button()).toBeNull()
  set([{ ...step, error: "<script>", state: "failed", title: "Failed" }])
  flush()
  expect(expanded()).toBe("true")
  expect(host.querySelector("script")).toBeNull()
  const trigger = button()
  trigger?.focus()
  for (const state of ["running", "failed", "waiting", "running"] as const) {
    set([{ ...step, state, title: state, output: "output" }])
    flush()
    expect(expanded()).toBe(String(state !== "running"))
    expect(document.activeElement).toBe(trigger)
    expect(host.textContent).toContain(state)
  }
  trigger?.click()
  flush()
  for (const state of ["done", "waiting", "failed", "running"] as const) {
    set([{ ...step, state, output: "new" }])
    flush()
    expect(expanded()).toBe("true")
  }
  expect(row).toBe(host.querySelector("[data-slot=tool]"))
  expect(mounts).toBe(1)
})
test("composes handlers and honors a manual close", () => {
  const [state, set] = createSignal<StepState>("failed")
  const click = vi.fn(),
    change = vi.fn()
  mount(() => (
    <TraceItem state={state()} onOpenChange={change}>
      <TraceTrigger onClick={click}>Details</TraceTrigger>
      <TraceContent>Body</TraceContent>
    </TraceItem>
  ))
  button()?.click()
  flush()
  expect(click).toHaveBeenCalledOnce()
  expect(change).toHaveBeenCalledWith(false)
  for (const s of ["running", "waiting", "done", "failed"] as const) {
    set(s)
    flush()
    expect(expanded()).toBe("false")
  }
})
test("preserves default rows and limits indentation", () => {
  const [title, set] = createSignal("Read")
  mount(() => (
    <Trace
      steps={[
        {
          ...step,
          title: title(),
          steps: [{ ...step, steps: [{ ...step, error: "error" }] }],
        },
      ]}
    />
  ))
  const row = button()
  row?.click()
  flush()
  set("Done")
  flush()
  expect(button()).toBe(row)
  expect(expanded()).toBe("true")
  expect(host.querySelectorAll(".pl-6")).toHaveLength(2)
})
test("surfaces a nested request while closed", () => {
  const [state, set] = createSignal<StepState>("running")
  const open = vi.fn()
  mount(() => (
    <Subagent
      step={{ ...step, steps: [{ ...step, state: state() }] }}
      onOpen={open}
    />
  ))
  button()?.click()
  flush()
  button()?.click()
  flush()
  set("waiting")
  flush()
  expect(open).toHaveBeenCalledWith("a")
  expect(expanded()).toBe("false")
  expect(button()?.textContent).toContain("Waiting for you")
  expect(host.firstElementChild?.getAttribute("data-state")).toBe("waiting")
})
test("nested steps can be drawn and answered", () => {
  const answer = vi.fn()
  mount(() => (
    <Subagent
      step={{ ...step, steps: [{ ...step, id: "b", state: "waiting" }] }}
      renderStep={(s) => (
        <button type="button" data-answer onClick={() => answer(s().id)}>
          Approve
        </button>
      )}
    />
  ))
  host.querySelector<HTMLElement>("[data-answer]")?.click()
  expect(answer).toHaveBeenCalledWith("b")
})
test("escapes strings and limits UTF-8 previews", () => {
  mount(() => (
    <Tool
      step={{
        ...step,
        state: "failed",
        input: { name: "test" },
        output: `${"한".repeat(5000)}<img>`,
      }}
    />
  ))
  expect(host.querySelector("dd")?.textContent).toBe("test")
  expect(host.textContent).not.toContain("<img>")
  host.querySelectorAll("button")[1]?.click()
  flush()
  expect(host.textContent).toContain("<img>")
  expect(host.querySelector("img")).toBeNull()
})
test("shows only known durations", () => {
  const [end, set] = createSignal<number>()
  mount(() => <Reasoning state="done" startedAt={0} endedAt={end()} />)
  expect(host.textContent).toBe("Thought")
  set(12000)
  flush()
  expect(host.textContent).toBe("Thought for 12s")
  expect(button()).toBeNull()
})
test("uses six decorative icons and prefers explicit children", () => {
  const states: StepState[] = [
    "running",
    "waiting",
    "queued",
    "done",
    "failed",
    "stopped",
  ]
  mount(() => (
    <Trace steps={[step]}>
      <For each={states}>{(s) => <StateIcon state={s} />}</For>
    </Trace>
  ))
  expect(host.textContent).toBe("")
  expect(host.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(6)
})
