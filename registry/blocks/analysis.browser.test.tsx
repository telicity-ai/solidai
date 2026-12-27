import "~/demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { createSignal, flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { createExampleMission } from "./mission-control/data"
import { MissionControl } from "./mission-control/mission-control"
import MissionDemo from "./mission-control/mission-control.demo"
import { exampleSpans } from "./run-inspector/data"
import { RunInspector } from "./run-inspector/run-inspector"
import InspectorDemo from "./run-inspector/run-inspector.demo"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View) {
  document.body.append(host)
  host.style.cssText = "width:280px"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("dark", "neutral")
})
function get(selector: string) {
  const node = host.querySelector<HTMLElement>(selector)
  if (!node) throw Error(selector)
  return node
}
function click(selector: string) {
  const node = get(selector)
  node.focus()
  node.click()
  flush()
}
for (const Demo of [MissionDemo, InspectorDemo]) {
  for (const theme of ["light", "dark", "neutral", "dark neutral"]) {
    test(`${Demo === MissionDemo ? "Mission" : "Inspector"} in ${theme}`, async () => {
      document.documentElement.classList.add(...theme.split(" "))
      mount(() => <Demo />)
      for (const width of [1440, 1000, 800, 600, 390, 280]) {
        host.style.height = width === 390 ? "540px" : "auto"
        host.style.width = `${width}px`
        await new Promise(requestAnimationFrame)
        const frame = get(
          "[data-slot=mission-control],[data-slot=run-inspector]",
        )
        expect(frame.scrollWidth).toBe(frame.clientWidth)
        expect(frame.scrollHeight).toBe(frame.clientHeight)
        for (const section of host.querySelectorAll("section")) {
          expect(
            section.scrollWidth,
            section.getAttribute("aria-label") ?? "",
          ).toBeLessThanOrEqual(section.clientWidth + 1)
        }
        const ids = [...host.querySelectorAll("[id]")].map((n) => n.id)
        expect(new Set(ids).size).toBe(ids.length)
        const result = await axe.run(host)
        expect(
          result.violations.flatMap((v) =>
            v.nodes.map((n) => [v.id, n.target, n.failureSummary]),
          ),
        ).toEqual([])
      }
    }, 20000)
  }
}
test("answer both cards and confirm stop", async () => {
  mount(() => <MissionDemo />)
  expect(get("h2").textContent).toContain("2")
  expect(get("table").textContent).toContain(
    "Fixer · Level 2 · Waiting · $0.72",
  )
  click("[data-response=approve]")
  expect(document.activeElement).toBe(get("[data-slot=approval]"))
  expect(get("table").textContent).toContain("Fixer · Level 2 · Running")
  expect(host.textContent).toContain("Approved the migration")
  expect(get("h2").textContent).toContain("1")
  click("[data-slot=question] input")
  await Promise.resolve()
  flush()
  expect(document.activeElement).toBe(get("[data-slot=question]"))
  expect(host.textContent).toContain("Nothing waiting")
  expect(host.textContent).toContain("Chose to fix")
  click("section:last-child button")
  click("section:last-child button:last-child")
  expect(host.textContent).toContain("Stopped all agents")
  expect(host.querySelector("section:last-child button")).toBeNull()
})
test("stop stays anchored, ignores repeated activation and retries", async () => {
  const [mission, set] = createSignal(createExampleMission())
  let calls = 0
  mount(() => (
    <MissionControl
      mission={mission()}
      onAction={async () => {
        calls++
        throw Error()
      }}
    />
  ))
  const selector = "section:last-child button"
  click(selector)
  click(selector)
  expect(calls).toBe(0)
  click(selector)
  const confirm = `${selector}:last-child`
  const before = get(confirm).getBoundingClientRect()
  set({ ...mission(), title: "x".repeat(200) })
  flush()
  expect(get(confirm).getBoundingClientRect().x).toBe(before.x)
  expect(get(confirm).getBoundingClientRect().y).toBe(before.y)
  click(confirm)
  click(confirm)
  expect(calls).toBe(1)
  await Promise.resolve()
  flush()
  expect(host.textContent).toContain("Could not stop")
  click(`${selector}:nth-child(2)`)
  expect(calls).toBe(2)
})
test("inspect, collapse and rerun", () => {
  mount(() => <InspectorDemo />)
  expect(get("h2").textContent).toBe("Model")
  click("[data-disclose]")
  expect(host.textContent).not.toContain("Search events")
  click("[role=treeitem]:last-child")
  expect(get("h2").textContent).toBe("pnpm test")
  expect(host.textContent).toContain("Retry test failed")
  click("button")
  expect(host.textContent).toContain("Example rerun requested from pnpm test")
})
test("own cost, partial totals, selection and literal errors", () => {
  const [spans, set] = createSignal(exampleSpans)
  mount(() => <RunInspector spans={spans()} onAction={() => {}} />)
  expect(get("dl").textContent).toContain("$1.60")
  set(
    exampleSpans.map((s) => ({
      ...s,
      cost: s.id === "plan" ? undefined : s.cost,
      endedAt: s.id === "plan" ? 200000 : s.endedAt,
    })),
  )
  flush()
  expect(get("dl").textContent).toContain("$1.29 (some costs unknown)")
  expect(host.textContent).toContain("Generate the patch")
  set([
    {
      startedAt: 0,
      id: "new",
      title: "New",
      state: "failed",
      error: "<img src=x>",
      cost: undefined,
    },
  ])
  flush()
  expect(get("h2").textContent).toBe("New")
  expect(host.textContent).toContain("<img src=x>")
  expect(host.querySelector("img")).toBeNull()
  expect(host.textContent).not.toContain("$0.00")
  set([])
  flush()
  expect(host.textContent).toContain("No steps yet")
})
test("several requests per agent, sorted by age, stay retryable", async () => {
  const mission = createExampleMission()
  const fixer = mission.run.runs?.find((r) => r.id === "fix")
  if (!fixer) throw Error("Missing agent")
  fixer.requests?.push({
    id: "earlier",
    createdAt: 1,
    type: "approval",
    state: "waiting",
    title: "First?",
    command: "check",
  })
  fixer.cost = undefined
  const ids: string[] = []
  mount(() => (
    <MissionControl
      mission={mission}
      onAction={async (a) => {
        if (a.type !== "stop") ids.push(a.requestId)
        throw Error("offline")
      }}
    />
  ))
  expect(get("h2").textContent).toContain("3")
  expect(host.textContent).toContain("$1.12 (some costs unknown)")
  expect(get("[data-slot=approval]").textContent).toContain("First?")
  click("[data-response=deny]")
  await Promise.resolve()
  flush()
  expect(host.textContent).toContain("Could not send")
  click("[data-response=deny]")
  await Promise.resolve()
  flush()
  expect(ids).toEqual(["earlier", "earlier"])
})
test("empty mission and completed work", () => {
  const [mission, set] = createSignal<ReturnType<
    typeof createExampleMission
  > | null>(null)
  mount(() => <MissionControl mission={mission()} onAction={() => {}} />)
  expect(host.textContent).toContain("No mission yet")
  set({
    title: "Complete",
    run: { id: "end", title: "Lead", state: "done", spans: [] },
  })
  flush()
  expect(host.textContent).toContain("Nothing waiting")
  expect(host.textContent).toContain("Cost unknown")
  expect(host.querySelector("button")).toBeNull()
})
