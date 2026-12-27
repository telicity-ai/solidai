import { render } from "@solidjs/web"
import { createSignal, For, flush } from "solid-js"
import { afterEach, beforeEach, expect, test } from "vitest"
import { commands, userEvent } from "vitest/browser"
import * as M from "../src/message-scroller"

// A task posted from rAF samples the completed frame, after resize delivery.
const painted = () =>
  new Promise<void>((r) =>
    requestAnimationFrame(() => {
      const c = new MessageChannel()
      c.port1.onmessage = () => {
        c.port1.close()
        c.port2.close()
        r()
      }
      c.port2.postMessage(0)
    }),
  )
const settle = async (n = 3) => {
  while (n--) await painted()
}
let dispose = () => {},
  host: HTMLElement
const loops: string[] = []
beforeEach(() => {
  const report = (e: ErrorEvent) => {
    if (/ResizeObserver/.test(e.message)) loops.push(e.message)
  }
  window.addEventListener("error", report, true)
  return () => window.removeEventListener("error", report, true)
})
afterEach(() => {
  dispose()
  host.remove()
  expect(loops.splice(0)).toEqual([])
})
async function setup(n = 60, cv = false) {
  host = document.body.appendChild(document.createElement("main"))
  const [rows, set] = createSignal(Array.from({ length: n }, (_, i) => i))
  let v!: HTMLDivElement
  dispose = render(
    () => (
      <M.MessageScrollerProvider autoScroll>
        <M.MessageScrollerRoot>
          <M.MessageScrollerViewport ref={v} style="height:240px;overflow:auto">
            <M.MessageScrollerContent>
              <For each={rows()}>
                {(i) => (
                  <M.MessageScrollerItem
                    messageId={String(i)}
                    scrollAnchor={i >= 1000}
                    style={
                      cv
                        ? "content-visibility:auto;contain-intrinsic-size:auto 120px"
                        : ""
                    }
                  >
                    <div
                      class="b"
                      style={`height:${cv ? 30 + ((i * 37) % 90) : 40}px`}
                    >
                      {i}
                    </div>
                  </M.MessageScrollerItem>
                )}
              </For>
            </M.MessageScrollerContent>
          </M.MessageScrollerViewport>
          <M.MessageScrollerButton />
        </M.MessageScrollerRoot>
      </M.MessageScrollerProvider>
    ),
    host,
  )
  flush()
  await settle()
  const row = (i: number) =>
    host.querySelector<HTMLElement>(`[data-message-id="${i}"] .b`)!
  return {
    v,
    row,
    set,
    gap: () => Math.round(v.scrollHeight - v.clientHeight - v.scrollTop),
    y: (i: number) =>
      row(i).getBoundingClientRect().top - v.getBoundingClientRect().top,
  }
}
test("A shrink at the bottom keeps following", async () => {
  const { row, gap } = await setup()
  row(59).style.height = "600px"
  await settle()
  expect(gap()).toBe(0)
  row(59).style.height = "40px"
  await settle()
  expect(gap()).toBe(0)
  row(59).style.height = "500px"
  await settle()
  expect(gap()).toBe(0)
})
test("A2 shrink then grow repeatedly in one frame each", async () => {
  const { row, gap } = await setup()
  const g: number[] = []
  for (const h of [600, 40, 300, 20, 500, 60, 700]) {
    row(59).style.height = h + "px"
    await painted()
    await painted()
    g.push(gap())
  }
  expect(g).toEqual(g.map(() => 0))
})
test("B touchmove or wheel that moves nothing keeps following", async () => {
  const { v, row, gap } = await setup()
  v.dispatchEvent(new Event("touchmove", { bubbles: true }))
  await settle()
  row(59).style.height = "300px"
  await settle(3)
  row(59).style.height = "400px"
  await settle()
  expect(gap()).toBe(0)
})
test("B2 wheel inside a nested scroller", async () => {
  const { row, gap } = await setup()
  const inner = document.createElement("div")
  inner.style.cssText = "height:200px;overflow:auto"
  inner.appendChild(document.createElement("div")).style.height = "900px"
  row(59).style.height = "auto"
  row(59).append(inner)
  await settle()
  expect(gap()).toBe(0)
  inner.scrollTop = 400
  inner.dispatchEvent(new WheelEvent("wheel", { deltaY: -50, bubbles: true }))
  await commands.wheelUp()
  await expect.poll(() => inner.scrollTop).toBeLessThan(400)
  await settle(3)
  row(59).style.paddingBottom = "300px"
  await settle()
  expect(gap()).toBe(0)
})
test("C growth above while reading never paints a jump", async () => {
  const { v, row, y } = await setup()
  v.scrollTop = 1000
  await settle()
  const at = y(27)
  const seen: number[] = []
  for (const h of [90, 200, 60]) {
    row(10).style.height = h + "px"
    for (let i = 0; i < 3; i++) {
      await painted()
      seen.push(Math.round(y(27) - at))
    }
  }
  expect(seen.every((d) => d === 0)).toBe(true)
})
test("D streaming growth at the bottom never paints a gap", async () => {
  const { row, gap } = await setup()
  const seen: number[] = []
  for (let h = 60; h < 260; h += 20) {
    row(59).style.height = h + "px"
    await painted()
    seen.push(gap())
  }
  expect(seen.every((d) => d === 0)).toBe(true)
})
test("E scrolling up through unmeasured rows: painted motion equals scroll", async () => {
  const { v } = await setup(400, true)
  await settle(20)
  const bad: number[] = []
  const view = v.getBoundingClientRect()
  const pick = () =>
    [...v.querySelectorAll<HTMLElement>("[data-message-id]")].find(
      (r) => r.getBoundingClientRect().top > view.top + 60,
    )!
  for (let i = 0; i < 40; i++) {
    const r = pick()
    const a = r.getBoundingClientRect().top
    v.scrollTop -= 90
    await painted()
    const moved = Math.round(r.getBoundingClientRect().top - a)
    if (moved !== 90) bad.push(moved)
  }
  expect(bad).toEqual([])
})
test("F real wheel up during fast streaming wins", async () => {
  const { v, row, gap } = await setup()
  let h = 40,
    frame = 0
  const loop = () => {
    h += 6
    row(59).style.height = `${h}px`
    frame = requestAnimationFrame(loop)
  }
  loop()
  try {
    await settle(10)
    await commands.wheelUp()
    await new Promise((r) => setTimeout(r, 250))
    const a = v.scrollTop
    const g = gap()
    await settle(20)
    expect(v.scrollTop).toBe(a)
    expect(g).toBeGreaterThan(100)
  } finally {
    cancelAnimationFrame(frame)
  }
})
test("G first question in an empty chat, reply, second question", async () => {
  const { set, row, gap, y } = await setup(0)
  set([1000])
  flush()
  await settle()
  set([1000, 1])
  flush()
  await settle()
  row(1).style.height = "700px"
  await settle()
  expect(gap()).toBe(0)
  set([1000, 1, 1001, 2])
  flush()
  await settle()
  expect(Math.round(y(1001))).toBe(64)
  row(2).style.height = "20px"
  await settle()
  expect(Math.round(y(1001))).toBe(64)
  row(2).style.height = "900px"
  await settle()
  expect(gap()).toBe(0)
})
test("H reading position survives an anchor-less append and tail removal", async () => {
  const { v, set, y } = await setup()
  v.scrollTop = 1000
  await settle()
  const at = y(27)
  set((r) => [...r, 200, 201])
  flush()
  await settle()
  set((r) => r.filter((x) => x !== 59 && x !== 3))
  flush()
  await painted()
  expect(y(27)).toBe(at)
})

test("a textarea arrow and stationary touch keep the question anchored", async () => {
  const { set, row, y, gap, v } = await setup()
  set((old) => [...old, 1000, 100])
  flush()
  await settle()
  const input = row(100).appendChild(document.createElement("textarea"))
  input.focus()
  await userEvent.keyboard("{ArrowUp}")
  v.dispatchEvent(new Event("touchmove", { bubbles: true }))
  await settle()
  row(100).style.height = "20px"
  await painted()
  expect(y(1000)).toBe(64)
  row(100).style.height = "800px"
  await painted()
  expect(gap()).toBe(0)
})

test("a resize during wheel scrolling preserves the actual user delta", async () => {
  const { v, row, y } = await setup()
  v.scrollTop = 1600
  await settle()
  for (const height of [105, 155]) {
    const before = v.scrollTop,
      top = y(40)
    let distance = 0,
      after: number | undefined
    // Change layout after native motion but before the viewport samples it.
    v.addEventListener(
      "scroll",
      () => {
        distance = before - v.scrollTop
        row(3).style.height = height + "px"
      },
      { capture: true, once: true },
    )
    v.addEventListener(
      "scroll",
      () => {
        after = y(40)
      },
      { once: true },
    )
    await commands.wheelUp()
    await expect.poll(() => after).toBeDefined()
    expect(distance).toBeGreaterThan(0)
    expect(after).toBe(top + distance)
    await settle()
  }
})
