import { render } from "@solidjs/web"
import type { FileChange, Run, StepState } from "@solidual/core"
import { createSignal, type Element, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { AgentInbox } from "./agent-inbox"
import { AgentTree } from "./agent-tree"
import { FileTree } from "./file-tree"
import { RunCard } from "./run-card"

const host = document.createElement("main")
let dispose: () => void
function mount(fn: () => Element) {
  document.body.append(host)
  dispose = render(fn, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  vi.useRealTimers()
})
function key(key: string, target: EventTarget = tree()) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  )
  flush()
}
const run = (id: string, state: StepState = "done", runs?: Run[]): Run => ({
  id,
  title: id,
  state,
  runs,
})
const buttons = () => Array.from(host.querySelectorAll("button"))
const tree = () => host.querySelector<HTMLElement>("[role=tree]") as HTMLElement
const items = () =>
  Array.from(host.querySelectorAll<HTMLElement>("[role=treeitem]"))
const active = () =>
  document.getElementById(tree().getAttribute("aria-activedescendant") ?? "")
test("focus holds order across replacements, additions and removals but never freezes the live count", async () => {
  const [runs, set] = createSignal([run("a"), run("b", "running")])
  const change = vi.fn()
  mount(() => <AgentInbox runs={runs()} value="a" onValueChange={change} />)
  const first = buttons()[0] as HTMLButtonElement
  first.focus()
  set([
    run("a", "waiting", [run("q", "waiting")]),
    run("b"),
    run("c", "running"),
  ])
  flush()
  expect(buttons()[0]).toBe(first)
  expect(host.querySelector("[role=status]")?.textContent).toBe("1 needs you")
  expect(document.activeElement).toBe(first)
  key("End", first)
  expect(document.activeElement).toBe(buttons()[2])
  key("Home", document.activeElement as HTMLElement)
  key("ArrowDown", first)
  expect(document.activeElement).toBe(buttons()[1])
  expect(change).not.toHaveBeenCalled()
  expect(buttons()[1]?.getAttribute("aria-current")).toBe("true")
  set([run("b"), run("c", "running")])
  flush()
  expect(document.activeElement).toBe(buttons()[1])
  buttons()[1]?.blur()
  await Promise.resolve()
  flush()
  expect(buttons()[0]?.dataset.run).toBe("c")
})
test("pointer freeze ends on touch release and window blur", () => {
  const [runs, set] = createSignal([run("a"), run("b")])
  mount(() => <AgentInbox runs={runs()} />)
  const list = buttons()[0]?.parentElement
  list?.dispatchEvent(
    new PointerEvent("pointerenter", { pointerType: "touch" }),
  )
  set([run("b", "waiting"), run("a")])
  flush()
  expect(buttons()[0]?.dataset.run).toBe("a")
  window.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch" }))
  flush()
  expect(buttons()[0]?.dataset.run).toBe("b")
  buttons()[0]?.focus()
  set([run("a", "waiting"), run("b")])
  flush()
  window.dispatchEvent(new Event("blur"))
  flush()
  expect(buttons()[0]?.dataset.run).toBe("a")
})
test("selection retries after rejection and ignores stale completions", async () => {
  let reject!: () => void
  const change = vi
    .fn<() => Promise<void>>()
    .mockImplementationOnce(
      () =>
        new Promise((_, no) => {
          reject = () => no(Error())
        }),
    )
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined)
  mount(() => <AgentInbox runs={[run("a"), run("b")]} onValueChange={change} />)
  buttons()[0]?.click()
  buttons()[0]?.click()
  expect(change).toHaveBeenCalledTimes(1)
  buttons()[1]?.click()
  await Promise.resolve()
  flush()
  expect(host.querySelector("[role=alert]")).toBeTruthy()
  buttons()[1]?.click()
  await Promise.resolve()
  reject()
  await Promise.resolve()
  flush()
  expect(host.querySelector("[role=alert]")).toBeNull()
  expect(buttons()[1]?.getAttribute("aria-current")).toBe("true")
})
test("distinguishes unknown, free, tiny and large prices and ticks only with valid running time", () => {
  vi.useFakeTimers()
  vi.setSystemTime(59000)
  const [data, set] = createSignal<Run>({
    ...run("job", "running"),
    startedAt: 0,
  })
  mount(() => <RunCard run={data()} />)
  const time = () => host.querySelector("[data-slot=run-duration]")?.textContent
  expect(time()).toBe("59s")
  expect(host.textContent).not.toContain("$")
  vi.advanceTimersByTime(1000)
  flush()
  expect(time()).toBe("1m")
  for (const [cost, text] of [
    [0, "$0.00"],
    [0.00003, "<$0.01"],
    [123456789, "$123,456,789.00"],
  ] as const) {
    set({ ...run("job"), startedAt: 0, endedAt: 3200, cost })
    flush()
    expect(host.textContent).toContain(text)
    vi.advanceTimersByTime(2000)
    flush()
    expect(time()).toBe("3s")
  }
  set({ ...run("job"), startedAt: 10, endedAt: 9 })
  flush()
  expect(time()).toBe("")
  set(run("job", "running"))
  flush()
  expect(time()).toBe("")
})
test("tree navigation, repeated letters, Korean, duplicate ids and hidden selection", () => {
  const [data, set] = createSignal(
    run("lead", "done", [
      run("Amy", "done", [run("x")]),
      run("Ana", "done", [run("x", "waiting")]),
      run("가방"),
    ]),
  )
  const change = vi.fn()
  mount(() => <AgentTree run={data()} onValueChange={change} />)
  tree().focus()
  key("a")
  key("a")
  expect(active()?.textContent).toContain("Ana")
  key("ArrowRight")
  key("Enter")
  expect(change).toHaveBeenCalledWith("x")
  expect(items()[4]?.getAttribute("aria-selected")).toBe("true")
  expect(items()[2]?.getAttribute("aria-selected")).toBe("false")
  key("ArrowLeft")
  key("ArrowLeft")
  expect(active()?.getAttribute("aria-expanded")).toBe("false")
  expect(active()?.textContent).toContain("Waiting")
  expect(active()?.getAttribute("aria-level")).toBe("2")
  expect(active()?.getAttribute("aria-posinset")).toBe("2")
  expect(active()?.getAttribute("aria-setsize")).toBe("3")
  key("*")
  expect(items()[4]?.getAttribute("aria-selected")).toBe("true")
  key("Home")
  key("가")
  expect(active()?.textContent).toContain("가방")
  set(run("lead"))
  flush()
  expect(active()).toBe(items()[0])
  expect(document.activeElement).toBe(tree())
  expect(active()?.hasAttribute("aria-expanded")).toBe(false)
})
const file = (
  path: string,
  status: FileChange["status"] = "modified",
): FileChange => ({ path, status, added: 0, removed: 0 })
test("folders, absolute and Windows paths, collisions, deletes and renames", () => {
  const [files, set] = createSignal<FileChange[]>([])
  const change = vi.fn()
  mount(() => <FileTree files={files()} onValueChange={change} />)
  expect(items()).toHaveLength(0)
  set([
    file("src"),
    file("src/lib/a.ts"),
    file("src\\lib\\a.ts", "deleted"),
    { ...file("/src/b.ts", "renamed"), from: "/old/b.ts" },
  ])
  flush()
  expect(items()).toHaveLength(5)
  expect(items()[0]?.textContent).toBe("/src")
  expect(items()[1]?.textContent).toContain("/old/b.ts → /src/b.ts")
  expect(items()[2]?.textContent).toBe("src/lib")
  expect(items()[3]?.textContent).toContain("Deleted")
  expect(items()[3]?.querySelector(".line-through")?.textContent).toBe("a.ts")
  key("End")
  key("ArrowUp")
  key(" ")
  expect(change).toHaveBeenCalledWith("src\\lib\\a.ts")
  items()[2]?.click()
  flush()
  expect(items()).toHaveLength(4)
  key("ArrowRight")
  expect(items()).toHaveLength(5)
})
test("files say how much changed and always name their state", () => {
  const file = (path: string, status: FileChange["status"], n = 0) => ({
    path,
    status,
    added: n,
    removed: n,
  })
  const files = [
    file("a.ts", "modified", 2),
    file("b.ts", "modified"),
    file("c.ts", "deleted", 3),
  ]
  mount(() => <FileTree files={files} />)
  const [a, b, c] = items()
  expect(a?.textContent).toContain("Modified +2 −2")
  expect(a?.querySelector(".sr-only")?.textContent).toBe("Modified")
  expect(b?.querySelector(".sr-only")).toBeNull()
  expect(b?.textContent).toContain("Modified")
  expect(c?.textContent).toContain("Deleted +3 −3")
})
