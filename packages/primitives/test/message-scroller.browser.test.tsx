import { render } from "@solidjs/web"
import { createSignal, For, flush } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { commands, userEvent } from "vitest/browser"
import {
  MessageScrollerButton as Button,
  MessageScrollerContent as Content,
  MessageScrollerItem as Item,
  type MessageScrollerDefaultScrollPosition,
  MessageScrollerProvider as Provider,
  MessageScrollerRoot as Root,
  useMessageScroller,
  useMessageScrollerVisibility,
  MessageScrollerViewport as Viewport,
} from "../src/message-scroller"

declare module "vitest/browser" {
  interface BrowserCommands {
    wheelUp(): Promise<void>
  }
}
const frame = () => new Promise(requestAnimationFrame)
async function frames(n = 3) {
  while (n--) await frame()
}
let dispose: () => void, host: HTMLElement
afterEach(() => {
  dispose()
  host.remove()
})
async function setup(
  mode: MessageScrollerDefaultScrollPosition = "end",
  anchor = -1,
  cv = false,
  hidden = false,
) {
  host = document.body.appendChild(document.createElement("main"))
  host.hidden = hidden
  const [rows, set] = createSignal(Array.from({ length: 500 }, (_, i) => i))
  let v!: HTMLDivElement,
    api!: ReturnType<typeof useMessageScroller>,
    visible!: ReturnType<typeof useMessageScrollerVisibility>
  function List() {
    api = useMessageScroller()
    visible = useMessageScrollerVisibility()
    return (
      <Root>
        <Viewport
          ref={v}
          style="height:240px;overflow:auto;overflow-anchor:auto"
        >
          <Content>
            <For each={rows()}>
              {(i) => (
                <Item
                  as="article"
                  messageId={String(i)}
                  scrollAnchor={i === anchor || i === 500}
                  style={
                    cv
                      ? "content-visibility:auto;contain-intrinsic-size:auto 120px"
                      : ""
                  }
                >
                  <div style="height:40px">{i}</div>
                </Item>
              )}
            </For>
          </Content>
        </Viewport>
        <Button />
        <input aria-label="After" />
      </Root>
    )
  }
  dispose = render(
    () => (
      <Provider autoScroll defaultScrollPosition={mode}>
        <List />
      </Provider>
    ),
    host,
  )
  flush()
  await frames()
  const row = (i: number) => {
    const element = host.querySelector<HTMLElement>(`[data-message-id="${i}"]`)
    if (!element) throw new Error(`Missing message ${i}`)
    return element
  }
  const button = host.querySelector("button")
  if (!button) throw new Error("Missing scroll button")
  return {
    v,
    api,
    visible,
    row,
    set,
    button,
    gap: () => v.scrollHeight - v.clientHeight - v.scrollTop,
    y: (i: number) =>
      row(i).getBoundingClientRect().top - v.getBoundingClientRect().top,
  }
}
test("1 follows growth and viewport resize", async () => {
  const { v, row, gap } = await setup()
  row(499).style.height = "400px"
  await frames()
  expect(gap()).toBe(0)
  v.style.height = "120px"
  await frames()
  expect(gap()).toBe(0)
})
test.each([false, true])(
  "2 wheel stops streaming, 5 no prepend frame, intrinsic %s",
  async (cv) => {
    const { v, row, set, visible } = await setup("end", -1, cv)
    await commands.wheelUp()
    await expect
      .poll(() => v.scrollTop + v.clientHeight < v.scrollHeight)
      .toBe(true)
    let stable = 0
    for (let i = 0; i < 90 && stable < 5; i++) {
      const pos = v.scrollTop,
        h = v.scrollHeight
      await frame()
      stable = pos === v.scrollTop && h === v.scrollHeight ? stable + 1 : 0
    }
    expect(stable).toBe(5)
    await frames()
    const id = Number(visible().visibleMessageIds[0])
    const read = row(id),
      top = read.getBoundingClientRect().top
    expect(top).toBeGreaterThanOrEqual(v.getBoundingClientRect().top)
    for (let i = 0; i < 10; i++) {
      row(499).append(document.createElement("br"), "text")
      await frame()
      expect(read.getBoundingClientRect().top).toBe(top)
    }
    set((old) => [...Array.from({ length: 50 }, (_, i) => i - 50), ...old])
    flush()
    for (let i = 0; i < 6; i++) {
      await frame()
      expect(read.getBoundingClientRect().top).toBe(top)
    }
    const img = document.createElement("img")
    row(id - 2).append(img)
    img.src =
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="90"/>'
    await img.decode()
    await frames()
    expect(read.getBoundingClientRect().top).toBe(top)
    v.style.height = "160px"
    await frames()
    expect(read.getBoundingClientRect().top).toBe(top)
  },
)
test("2 Home stops, 3 button resumes, 8 motion flag", async () => {
  const { v, button, gap, row } = await setup()
  v.focus()
  await userEvent.keyboard("{Home}")
  await expect.poll(() => v.scrollTop).toBe(0)
  row(499).style.height = "100px"
  await frames()
  expect(v.scrollTop).toBe(0)
  await userEvent.click(button)
  expect(v.hasAttribute("data-autoscrolling")).toBe(true)
  await expect.poll(gap).toBe(0)
  row(499).style.height = "200px"
  await frames()
  expect(gap()).toBe(0)
})
test("4 peek until reply fills viewport", async () => {
  const { set, y, row, gap } = await setup()
  set((old) => [...old, 500])
  flush()
  await frames()
  expect(y(500)).toBe(64)
  set((old) => [...old, 501])
  flush()
  await frames()
  expect(y(500)).toBe(64)
  row(501).style.height = "300px"
  await frames()
  expect(gap()).toBe(0)
  row(501).style.height = "360px"
  await frames()
  expect(gap()).toBe(0)
})
test.each([470, 499, -1])("6 last-anchor %i", async (id) => {
  const { gap, y } = await setup("last-anchor", id)
  if (id === 470) expect(y(id)).toBe(64)
  else expect(gap()).toBe(0)
})
test("7 waits for hidden panel", async () => {
  const { v, gap } = await setup("end", -1, false, true)
  expect(v.hasAttribute("data-pending-scroll")).toBe(true)
  host.hidden = false
  await frames()
  expect(v.hasAttribute("data-pending-scroll")).toBe(false)
  expect(gap()).toBe(0)
})
test("8 reduced motion and 3 scrollToEnd", async () => {
  const { api, gap, v } = await setup("start")
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: true,
  } as MediaQueryList)
  api().scrollToEnd({ behavior: "smooth" })
  expect(gap()).toBe(0)
  api().scrollToMessage("25")
  expect(v.scrollTop).toBe(1000)
})
test("9 inert latest is skipped by Tab", async () => {
  const { v, button } = await setup()
  expect(button.inert).toBe(true)
  v.focus()
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(button.nextElementSibling)
})
test("disconnects observers and scroll listeners", async () => {
  const abort = vi.spyOn(AbortController.prototype, "abort")
  const ro = vi.spyOn(ResizeObserver.prototype, "disconnect"),
    mo = vi.spyOn(MutationObserver.prototype, "disconnect")
  const { api, v } = await setup()
  dispose()
  dispose = () => {}
  expect(abort).toHaveBeenCalled()
  expect(ro).toHaveBeenCalled()
  expect(mo).toHaveBeenCalled()
  expect(v.isConnected).toBe(false)
  expect(api().scrollToEnd()).toBe(false)
})
