import { render } from "@solidjs/web"
import type { Span } from "@solidual/core"
import { createSignal, type Element, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { Lanes } from "./lanes"
import { Usage } from "./usage"
import { Waterfall } from "./waterfall"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => Element) {
  document.body.append(host)
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
})
const span = (id: string, endedAt?: number, spans?: Span[]): Span => ({
  id,
  title: id,
  startedAt: 0,
  endedAt,
  state: endedAt === undefined ? "running" : "done",
  spans,
})
const tree = () => host.querySelector("[role=tree]") as HTMLElement
const rows = () => [...host.querySelectorAll("[role=treeitem]")]
function key(key: string) {
  tree().dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  )
  flush()
}
test("nested exclusive time, missing costs, updates, collapsed ancestors", () => {
  const [now, set] = createSignal(3000)
  const branch = span("root", 10000, [
    span("parent", 9000, [{ ...span("child"), cost: 0 }]),
  ])
  mount(() => <Waterfall spans={[branch]} now={now()} />)
  expect(rows()[1]?.textContent).toContain("Slowest")
  expect(
    [...host.querySelectorAll("[data-slot=waterfall-cost]")].map(
      (e) => e.textContent,
    ),
  ).toEqual(["", "", "$0.00"])
  set(8000)
  flush()
  expect(rows()[2]?.textContent).toContain("Slowest")
  key("ArrowRight")
  key("ArrowLeft")
  expect(rows()[1]?.textContent).toContain("Slowest inside")
  key("ArrowLeft")
  key("ArrowLeft")
  expect(rows()[0]?.textContent).toContain("Slowest inside")
})
test("focus follows id on insertion, controlled refusal and failed retry", async () => {
  const [list, set] = createSignal([span("a"), span("b")])
  let fail!: () => void
  const change = vi.fn().mockImplementationOnce(
    () =>
      new Promise<void>((_, reject) => {
        fail = () => reject()
      }),
  )
  mount(() => (
    <Waterfall spans={list()} now={0} value="a" onValueChange={change} />
  ))
  tree().focus()
  key("ArrowDown")
  const old = rows()[1]
  set([span("c"), span("a"), span("b")])
  flush()
  expect(document.activeElement).toBe(tree())
  expect(rows()[2]).toBe(old)
  expect(tree().getAttribute("aria-activedescendant")).toBe(old?.id)
  key("Enter")
  key("Enter")
  expect(change).toHaveBeenCalledTimes(1)
  fail()
  await Promise.resolve()
  flush()
  expect(host.querySelector("[role=alert]")).toBeTruthy()
  key("Enter")
  expect(change).toHaveBeenLastCalledWith("b")
  expect(host.querySelector("[role=alert]")).toBeNull()
  expect(rows()[1]?.getAttribute("aria-selected")).toBe("true")
  expect(host.querySelector("[data-slot=waterfall-cost]")).toBeNull()
})
test("one accessible timeline including empty lanes and a live bar", () => {
  const [now, set] = createSignal(1000)
  const [count, resize] = createSignal(0)
  mount(() => (
    <Lanes
      now={now()}
      lanes={Array.from({ length: count() }, (_, i) => ({
        id: String(i),
        title: "Agent",
        spans: i ? [] : [span("work", 5000), span("live")],
      }))}
    />
  ))
  expect(host.querySelectorAll("tbody tr")).toHaveLength(0)
  resize(50)
  flush()
  expect(host.querySelectorAll("tbody tr")).toHaveLength(51)
  expect(
    [...host.querySelectorAll("tbody tr:nth-child(2) > *")].map(
      (e) => e.textContent,
    ),
  ).toEqual(["Agent", "live", "Running", "0s", "1s"])
  const bars = host.querySelectorAll<HTMLElement>("[data-slot=lane-bar]")
  expect(bars[0]?.closest("[aria-hidden=true]")).toBeTruthy()
  expect(host.querySelector("[tabindex]")).toBeNull()
  const fixed = bars[0]?.style.width
  set(2000)
  flush()
  expect(bars[0]?.style.width).toBe(fixed)
  expect(bars[1]?.style.width).toContain("40%")
})
test("budget boundaries, custom currency and included tokens", () => {
  const [cost, set] = createSignal<number>()
  const [budget, limit] = createSignal<number>()
  mount(() => (
    <Usage
      cost={cost()}
      budget={budget()}
      usage={{ input: 112000, output: 4100, cached: 80000, reasoning: 1200 }}
      format={(n) => `${n.toFixed(2)} EUR`}
    />
  ))
  const meter = () => host.querySelector("[role=meter]")
  expect(host.textContent).toContain("Cost unknown")
  set(0)
  flush()
  expect(meter()).toBeNull()
  limit(0)
  flush()
  expect(meter()?.getAttribute("aria-valuenow")).toBe("0")
  set(1)
  flush()
  expect(host.textContent).toContain("Over budget by 1.00 EUR")
  limit(5)
  set(4.999)
  flush()
  expect(meter()?.getAttribute("aria-valuetext")).toContain(
    "Less than 5.00 EUR",
  )
  expect(meter()?.getAttribute("aria-valuenow")).toBe("99")
  for (const label of ["112k in", "4.1k out", "80k cached", "1.2k reasoning"])
    expect(host.textContent).toContain(label)
  set(undefined)
  flush()
  expect(meter()).toBeNull()
})
test("a lane names each state that needs attention once", () => {
  const list = ["a", "b", "c"].map((id) => span(id, 5))
  mount(() => (
    <Lanes
      now={9}
      lanes={[
        { id: "1", title: "One", spans: list },
        {
          id: "2",
          title: "Two",
          spans: [...list, span("d"), { ...span("e"), state: "waiting" }],
        },
      ]}
    />
  ))
  expect(
    [...host.querySelectorAll("[data-slot=lane-track]")].map(
      (e) => e.previousElementSibling?.textContent,
    ),
  ).toEqual(["OneDone", "TwoWaiting · Running"])
})
test("an unknown cost still shows the budget", () => {
  mount(() => <Usage budget={5} />)
  expect(host.textContent).toBe("Cost unknownBudget $5.00")
})
