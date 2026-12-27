import "../../demo.css"
import { render } from "@solidjs/web"
import type { Span, StepState } from "@solidual/core"
import axe from "axe-core"
import { flush, type Element as View } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { Lanes } from "./lanes"
import { Usage } from "./usage"
import { Waterfall } from "./waterfall"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View, width = 280) {
  document.body.append(host)
  host.style.width = `${width}px`
  host.className = "bg-card text-card-foreground"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
  document.documentElement.classList.remove("light", "dark", "neutral")
})
const states: StepState[] = [
  "done",
  "failed",
  "waiting",
  "running",
  "queued",
  "stopped",
]
const spans = states.map((state, i) => ({
  id: state,
  title: "x".repeat(200),
  state,
  startedAt: i * 1000,
  endedAt: 5000,
}))
for (const mode of ["light", "dark", "neutral", "dark neutral"]) {
  test(`narrow, deep timelines and meter in ${mode}`, async () => {
    document.documentElement.classList.add(...mode.split(" "))
    let root: Span = { ...(spans[0] as Span), id: "leaf", cost: 1.84 }
    for (let i = 0; i < 10; i++)
      root = { ...root, id: String(i), spans: [root] }
    mount(() => (
      <>
        <Lanes lanes={[{ title: "Agent", id: "a", spans }]} />
        <Waterfall spans={[root, ...spans]} value="done" />
        <Usage
          cost={5.01}
          budget={5}
          usage={{ input: 0, output: 0, cached: 0, reasoning: 0 }}
        />
      </>
    ))
    await new Promise((r) => setTimeout(r, 60))
    expect(host.scrollWidth).toBe(280)
    const bars = [...host.querySelectorAll("[data-slot=lane-bar]")].map((e) =>
      e.getBoundingClientRect(),
    )
    expect(new Set(bars.map((r) => r.top)).size).toBe(6)
    const track = host
      .querySelector("[data-slot=lane-track]")
      ?.getBoundingClientRect()
    expect(bars.at(-1)?.width).toBe(2)
    expect(bars.at(-1)?.right).toBe(track?.right)
    const result = await axe.run(host)
    expect(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.failureSummary),
      ]),
    ).toEqual([])
  })
}
// Apple M4, headless Chromium 159, 760px, 1,000 flat priced rows.
// 100 repeated events, one per frame, dispatch through layout (excluding paint).
// Median 1.1ms, p95 1.4ms, max 2.0ms. Timing is diagnostic, not a CI threshold.
test("held ArrowDown updates a thousand spans", async () => {
  const list = Array.from(
    { length: 1000 },
    (_, i): Span => ({
      id: String(i),
      title: `Task ${i}`,
      state: "done",
      startedAt: i,
      endedAt: i + 1,
      cost: 1,
    }),
  )
  mount(() => <Waterfall spans={list} />, 760)
  const tree = host.firstElementChild as HTMLElement
  tree.focus()
  const times: number[] = []
  for (let i = 0; i < 100; i++) {
    await new Promise(requestAnimationFrame)
    const start = performance.now()
    tree.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        repeat: true,
        bubbles: true,
        cancelable: true,
      }),
    )
    flush()
    const active = document.getElementById(
      tree.getAttribute("aria-activedescendant") ?? "",
    )
    active?.getBoundingClientRect()
    times.push(performance.now() - start)
    expect(active?.getAttribute("data-index")).toBe(String(i + 1))
  }
  times.sort((a, b) => a - b)
  console.log("ArrowDown ms p50, p95, max", times[49], times[94], times[99])
}, 20000)
for (const width of [360, 760]) {
  test(`track origins align across depths and lanes at ${width}px`, () => {
    const child = { ...(spans[0] as Span), id: "child" }
    mount(
      () => (
        <>
          <Lanes
            class="p-0"
            lanes={spans.map((s) => ({ id: s.id, title: s.id, spans: [s] }))}
          />
          <Waterfall
            spans={[
              { ...child, id: "parent", spans: [child] },
              { ...child, id: "sibling", cost: 0 },
            ]}
          />
        </>
      ),
      width,
    )
    expect(host.scrollWidth).toBe(width)
    expect(
      getComputedStyle(host.firstElementChild as HTMLElement).paddingLeft,
    ).toBe("0px")
    for (const slot of ["waterfall-bar", "lane-track"]) {
      const tracks = [...host.querySelectorAll(`[data-slot="${slot}"]`)]
      expect(
        new Set(tracks.map((t) => t.getBoundingClientRect().left)).size,
      ).toBe(1)
    }
  })
}
