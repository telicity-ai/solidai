import "../../demo.css"
import { render } from "@solidjs/web"
import type { Run, StepState } from "@solidual/core"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { AgentInbox } from "./agent-inbox"
import { AgentTree } from "./agent-tree"
import { FileTree } from "./file-tree"
import { RunCard } from "./run-card"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View) {
  document.body.append(host)
  host.className = "w-[280px] bg-card text-card-foreground"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("light", "dark", "neutral")
})
const states: StepState[] = [
  "running",
  "queued",
  "done",
  "waiting",
  "stopped",
  "failed",
]
const runs = states.map((state) => ({
  state,
  id: state,
  title: "x".repeat(200),
}))
const file = {
  path: `src/lib/${"x".repeat(200)}.tsx`,
  status: "deleted",
  added: 0,
  removed: 3,
} as const
for (const mode of ["light", "dark", "neutral", "dark neutral"]) {
  test(`narrow and deep in ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    let root: Run = { state: "waiting", title: "Task", id: "last" }
    for (let i = 0; i < 10; i++)
      root = { state: "running", id: String(i), title: "Agent", runs: [root] }
    mount(() => (
      <>
        <AgentInbox runs={runs} />
        <AgentTree run={root} />
        <FileTree
          files={[
            file,
            { ...file, path: "other.ts", status: "renamed", from: file.path },
          ]}
        />
        {runs.map((run) => (
          <RunCard run={{ ...run, cost: 1e40, detail: run.title }} />
        ))}
      </>
    ))
    expect(host.scrollWidth).toBe(280)
    const ext = host.querySelector<HTMLElement>(
      "[data-status=deleted] .truncate + span",
    )
    expect(ext?.textContent).toBe(".tsx")
    expect(ext?.scrollWidth).toBe(ext?.clientWidth)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
  })
}
test("scrolling the inbox away releases the pointer lock", () => {
  const [list, set] = createSignal(runs)
  mount(() => <AgentInbox runs={list()} />)
  const button = host.querySelector("button") as HTMLElement
  const rect = button.getBoundingClientRect()
  button.dispatchEvent(
    new PointerEvent("pointermove", {
      bubbles: true,
      clientX: rect.x + 4,
      clientY: rect.y + 4,
    }),
  )
  set(
    runs.map((r) => ({
      ...r,
      state: r.state === "queued" ? "waiting" : "done",
    })),
  )
  flush()
  expect(host.querySelector("button")).toBe(button)
  host.style.transform = "translateY(-2000px)"
  window.dispatchEvent(new Event("scroll"))
  flush()
  host.style.transform = ""
  expect(host.querySelector("button")?.dataset.run).toBe("queued")
})
test("5000 entries support direct keyboard jumps and preserve row identity", () => {
  const files = Array.from({ length: 5000 }, (_, i) => ({
    ...file,
    path: `${String(i).padStart(4, "0")}.ts`,
  }))
  mount(() => <FileTree files={files} />)
  const root = host.querySelector<HTMLElement>("[role=tree]") as HTMLElement
  const last = root.lastElementChild
  root.focus()
  root.dispatchEvent(
    new KeyboardEvent("keydown", { key: "End", bubbles: true }),
  )
  flush()
  expect(root.getAttribute("aria-activedescendant")).toBe(last?.id)
  expect(root.lastElementChild).toBe(last)
  expect(last?.getAttribute("data-active")).toBe("true")
  root.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
  )
  flush()
  expect(last?.getAttribute("aria-selected")).toBe("true")
}, 20000)
test("focus stays visible and the live count is unchanged across fresh snapshots", async () => {
  const [list, set] = createSignal(runs)
  mount(() => (
    <>
      <AgentInbox runs={list()} />
      <AgentTree
        run={{ id: "root", title: "Lead", state: "running", runs: list() }}
      />
    </>
  ))
  const root = host.querySelector<HTMLElement>("[role=tree]") as HTMLElement
  const status = host.querySelector("[role=status]") as HTMLElement
  const observer = new MutationObserver(() => {})
  observer.observe(status, {
    childList: true,
    characterData: true,
    subtree: true,
  })
  root.focus()
  const first = root.firstElementChild as HTMLElement
  expect(getComputedStyle(first).outlineWidth).toBe("2px")
  set(runs.map((run) => ({ ...run })))
  flush()
  expect(observer.takeRecords()).toHaveLength(0)
  expect(root.firstElementChild).toBe(first)
  observer.disconnect()
})
test("the inbox has one tab stop that follows focus and falls back to the selection", () => {
  mount(() => (
    <>
      <AgentInbox runs={runs} value="running" />
      <button type="button" data-after>
        After
      </button>
    </>
  ))
  const stops = () =>
    [...host.querySelectorAll<HTMLElement>("[data-run][tabindex='0']")].map(
      (n) => n.dataset.run,
    )
  expect(stops()).toEqual(["running"])
  const rows = [...host.querySelectorAll<HTMLElement>("[data-run]")]
  const at = rows.findIndex((n) => n.dataset.run === "running")
  rows[at]?.focus()
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft"])
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true }),
    )
  flush()
  expect(document.activeElement).toBe(rows[at + 1])
  expect(stops()).toEqual([rows[at + 1]?.dataset.run])
  host.querySelector<HTMLElement>("[data-after]")?.focus()
  flush()
  expect(stops()).toEqual(["running"])
})
test("selected rows keep readable text", async () => {
  document.documentElement.classList.add("neutral")
  const done: Run = { id: "a", title: "Done", state: "done" }
  mount(() => (
    <>
      <AgentInbox runs={[done]} value="a" />
      <AgentTree run={done} value="a" />
      <FileTree files={[{ ...file, status: "modified" }]} value={file.path} />
    </>
  ))
  const result = await axe.run(host)
  expect(result.violations.map((v) => v.nodes.map((n) => n.html))).toEqual([])
})
