import "../../demo.css"
import { render } from "@solidjs/web"
import type { LedgerEntry, Run } from "@solidual/core"
import axe from "axe-core"
import { createSignal, type Element, flush } from "solid-js"
import { afterEach, assert, expect, test, vi } from "vitest"
import ArtifactExample from "./artifact.demo"
import { Handoff } from "./handoff"
import { Ledger } from "./ledger"
import { Recap } from "./recap"
import WebExample from "./web-preview.demo"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => Element) {
  document.body.append(host)
  host.style.width = "280px"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral", "light")
})
const long = "x".repeat(200)
function entry(
  id: string,
  undo: LedgerEntry["undo"] = "available",
  title = id,
) {
  return { id, at: 0, title, undo }
}
test("undo locks and errors belong to one entry and availability period", async () => {
  const [items, set] = createSignal([entry("a"), entry("b")])
  const a = Promise.withResolvers<void>(),
    b = Promise.withResolvers<void>(),
    retry = Promise.withResolvers<void>()
  const action = vi
    .fn()
    .mockReturnValueOnce(a.promise)
    .mockReturnValueOnce(b.promise)
    .mockReturnValueOnce(retry.promise)
  mount(() => (
    <Ledger entries={items().map((i) => ({ ...i }))} onUndo={action} />
  ))
  const first = host.querySelector("button")
  assert(first)
  first.focus()
  first.click()
  first.click()
  flush()
  expect(document.activeElement).toBe(
    host.querySelector("[data-slot=ledger-row]"),
  )
  host.querySelector("button")?.click()
  flush()
  expect(action.mock.calls).toEqual([["a"], ["b"]])
  expect(host.querySelectorAll("[role=status]")).toHaveLength(2)
  set([entry("a"), entry("b", "done")])
  flush()
  a.reject()
  b.resolve()
  await Promise.resolve()
  flush()
  expect(host.textContent).toContain("Could not undo. Try again.")
  expect(host.textContent).toContain("Undone")
  host.querySelector("button")?.click()
  flush()
  set([entry("a", "done"), entry("c")])
  flush()
  set([entry("a"), entry("c")])
  flush()
  retry.reject()
  await Promise.resolve()
  flush()
  expect(host.querySelector("[role=alert]")).toBeNull()
  expect(host.querySelectorAll("button")).toHaveLength(2)
  set([])
  flush()
  expect(host.textContent).toBe("No changes yet")
})
test("a resolved undo stays locked until the owner changes the entry", async () => {
  const [items, set] = createSignal([entry("a")])
  const undo = vi.fn()
  mount(() => <Ledger entries={items()} onUndo={undo} />)
  host.querySelector("button")?.click()
  await Promise.resolve()
  flush()
  expect(host.querySelector("button")).toBeNull()
  expect(host.textContent).toContain("Undoing…")
  set([entry("a", "done")])
  flush()
  expect(host.textContent).toContain("Undone")
  expect(undo).toHaveBeenCalledOnce()
})
test("late rejection after replacement or removal", async () => {
  const [items, set] = createSignal([entry("a"), entry("b")])
  const both = Promise.withResolvers<void>()
  mount(() => <Ledger entries={items()} onUndo={() => both.promise} />)
  for (const button of host.querySelectorAll("button")) button.click()
  flush()
  set([entry("c")])
  flush()
  set([entry("c"), entry("a")])
  flush()
  both.reject()
  await Promise.resolve()
  flush()
  expect(host.querySelectorAll("button")).toHaveLength(2)
  expect(host.querySelector("[role=alert]")).toBeNull()
})
test("recap counts nested waits and top-level outcomes independently", () => {
  const waiting: Run = { id: "w", title: "wait", state: "waiting", endedAt: 1 }
  const [runs, set] = createSignal<Run[]>(
    [
      {
        ...waiting,
        state: "failed",
        runs: [{ ...waiting, runs: [waiting, { ...waiting, id: "2" }] }],
      },
      { ...waiting, state: "done", endedAt: 5 },
      { ...waiting, state: "done", endedAt: 6 },
      { ...waiting, state: "stopped", endedAt: undefined },
    ].map((v, i) => ({
      ...v,
      id: String(i),
      state: v.state as Run["state"],
      endedAt: i === 0 ? undefined : v.endedAt,
    })),
  )
  const [active, enable] = createSignal(true),
    open = vi.fn()
  mount(() => (
    <Recap since={5} runs={runs()} onOpen={active() ? open : undefined} />
  ))
  const buttons = Array.from(host.querySelectorAll("button"))
  expect(buttons.map((b) => b.textContent)).toEqual([
    "2 things need you",
    "1 run failed",
    "1 run finished",
    "1 run stopped",
  ])
  for (const b of buttons) b.click()
  expect(open.mock.calls.flat()).toEqual([
    "waiting",
    "failed",
    "done",
    "stopped",
  ])
  enable(false)
  set([waiting])
  flush()
  expect(host.querySelector("button")).toBeNull()
  expect(host.textContent).toBe("1 thing needs you")
  set([])
  flush()
  expect(host.textContent).toBe("Nothing new")
})
for (const mode of ["light", "dark", "neutral", "dark neutral"])
  test(`equal rows and lists at 280px in ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    const items = [
      { id: "1", title: long },
      { id: "2", title: long, reason: long },
    ]
    const states: LedgerEntry["undo"][] = [
      "available",
      "running",
      "done",
      "impossible",
    ]
    mount(() => (
      <>
        <Ledger
          entries={[
            ...states.map((s) => entry(s, s, long)),
            ...states.map((s) => entry(`${s}2`, s, "Short")),
          ]}
          onUndo={() => {}}
        />
        <Handoff
          dir="rtl"
          handoff={{ from: long, to: long, passed: items, omitted: items }}
        />
        <Handoff handoff={{ from: "A", to: "B", passed: [], omitted: [] }} />
        <Recap runs={[{ id: "a", state: "waiting", title: long }]} since={1} />
        <ArtifactExample />
        <WebExample />
      </>
    ))
    const heights = Array.from(
      host.querySelectorAll("[data-slot=ledger-row]"),
      (row) => row.getBoundingClientRect().height,
    )
    expect(new Set(heights.slice(0, 4)).size).toBe(1)
    expect(new Set(heights.slice(4)).size).toBe(1)
    const style = Array.from(host.querySelectorAll("li:first-child"), (li) => {
      const s = getComputedStyle(li)
      return [s.color, s.fontSize]
    })
    expect(style[0]).toEqual(style[1])
    expect(host.textContent).toContain("NothingLeft outNothing")
    const arrow = host.querySelector("[dir=rtl] svg")
    assert(arrow)
    expect(getComputedStyle(arrow).rotate).toBe("180deg")
    expect(host.scrollWidth).toBe(280)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
    ).toEqual([])
  })
test("a parent update moves focus only when removing the focused undo", () => {
  const [state, set] = createSignal<LedgerEntry["undo"]>("available")
  mount(() => (
    <Ledger entries={[entry("a", state()), entry("b")]} onUndo={() => {}} />
  ))
  host.querySelector("button")?.focus()
  set("done")
  flush()
  expect(document.activeElement).toBe(
    host.querySelector("[data-slot=ledger-row]"),
  )
})
