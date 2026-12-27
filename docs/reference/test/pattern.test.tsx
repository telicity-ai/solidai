import { createRoot, createSignal, flush } from "solid-js"
import { render } from "@solidjs/web"
import { expect, test, vi } from "vitest"
import { Search } from "lucide"
import { cn, createNow, Icon, Row, TraceLine, TraceTitle } from "../src/pattern"
import type { StepState } from "../src/core"
const tick = () => new Promise((r) => setTimeout(r, 30))
test("pattern", async () => {
  const el = document.body.appendChild(document.createElement("div")); const [s, set] = createSignal<StepState>("running"); const [c, setC] = createSignal("px-4")
  render(() => <><TraceLine state={s()} class={c()} aria-label="x"><TraceTitle>Hi</TraceTitle></TraceLine><Row>inside</Row></>, el); flush(); await tick()
  const line = el.querySelector("[data-slot]")!; expect(line.className).toBe("flex text-sm px-4"); expect(line.getAttribute("aria-label")).toBe("x"); expect(line.querySelector("svg")).toBeNull()
  set("done"); setC("px-6"); flush(); expect(line.getAttribute("data-state")).toBe("done"); expect(line.className).toBe("flex text-sm px-6"); expect(line.querySelector("path")!.getAttribute("d")).toBe("M20 6 9 17l-5-5"); expect(line.querySelector("span")!.dataset.state).toBe("done")
  const b = el.querySelector("button")!; expect(b.getAttribute("aria-expanded")).toBe("false"); b.click(); flush(); await tick(); expect(b.getAttribute("aria-expanded")).toBe("true"); expect(el.textContent).toContain("inside")
})
test("icon draws every shape in the SVG namespace", () => {
  const el = document.createElement("div"); render(() => <Icon icon={Search} />, el); flush()
  expect([...el.querySelector("svg")!.children].map((c) => [c.tagName, c.namespaceURI]).sort()).toEqual([["circle", "http://www.w3.org/2000/svg"], ["path", "http://www.w3.org/2000/svg"]])
})
test("the clock runs only while it is needed", () => {
  vi.useFakeTimers(); vi.setSystemTime(0)
  const [on, setOn] = createSignal(false); let now!: () => number
  const dispose = createRoot((d) => { now = createNow(on); return d }); flush()
  vi.advanceTimersByTime(5000); flush(); expect(now()).toBe(0); expect(vi.getTimerCount()).toBe(0)
  setOn(true); flush(); vi.advanceTimersByTime(2000); flush(); expect(now()).toBe(7000)
  setOn(false); flush(); expect(vi.getTimerCount()).toBe(0); dispose(); vi.useRealTimers()
})
test("the user's class wins over our tokens", () => {
  expect(cn("rounded-card shadow-card animate-shimmer ease-out-strong text-waiting", "rounded-none shadow-none animate-none ease-linear text-red-500")).toBe("rounded-none shadow-none animate-none ease-linear text-red-500")
})
