import "~/demo.css"
import { render } from "@solidjs/web"
import axe from "axe-core"
import { createSignal, flush, Show } from "solid-js"
import { assert, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { Marker } from "./marker"
import { Message, MessageContent } from "./message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "./message-scroller"
import { PromptInput } from "./prompt-input"
import { StreamText } from "./stream-text"

async function settle() {
  for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
}
test("500 turns, streaming while reading, Latest and Stop", async () => {
  const host = document.body.appendChild(document.createElement("main"))
  host.style.width = "280px"
  const [question, ask] = createSignal("")
  const [running, start] = createSignal(false)
  const [answer, append] = createSignal("")
  const [cancel, setCancel] = createSignal(true)
  const history = Array.from({ length: 500 }, (_, i) => ({
    id: String(i),
    text: `Example ${i}`,
  }))
  const rows = () =>
    [
      ...history,
      ...(question()
        ? [
            { id: "q", text: question() },
            { id: "a", text: answer() },
          ]
        : []),
    ].map((m) => ({ ...m }))
  const mounts = vi.fn()
  function Turn(props: { id: string; text: string }) {
    mounts()
    return (
      <Message from={props.id === "q" ? "user" : "assistant"}>
        <MessageContent>
          <Show when={props.id === "a"} fallback={props.text}>
            <StreamText streaming={running()} text={props.text} />
          </Show>
        </MessageContent>
      </Message>
    )
  }
  const dispose = render(
    () => (
      <>
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent
                messages={rows()}
                aria-busy={running() ? "true" : "false"}
              >
                {(m) => <Turn id={m().id} text={m().text} />}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton
              onClick={(e) => {
                if (cancel()) e.preventDefault()
              }}
            />
          </MessageScroller>
        </MessageScrollerProvider>
        <Marker variant="separator">Example conversation</Marker>
        <PromptInput
          status={running() ? "streaming" : "ready"}
          onSubmit={(text) => {
            ask(text)
            start(true)
          }}
          onStop={() => start(false)}
        />
      </>
    ),
    host,
  )
  try {
    flush()
    await settle()
    const viewport = host.querySelector<HTMLElement>("[role=region]")
    const latest = host.querySelector<HTMLButtonElement>(
      "[data-slot=message-scroller-button]",
    )
    const field = host.querySelector("textarea")
    assert(latest && field && viewport)
    expect(latest.offsetHeight).toBe(0)
    field.focus()
    await userEvent.keyboard("Explain{Enter}")
    await settle()
    const last = host.querySelector('[data-message-id="a"]')
    assert(last)
    const long = "x".repeat(300)
    for (const part of [
      long,
      "\n\n```js\n",
      long,
      `\n\`\`\`\n\n| A | B |\n|---|---|\n| ${long} | end |`,
    ]) {
      append((t) => t + part)
      flush()
      await settle()
    }
    expect(host.querySelector('[data-message-id="a"]')).toBe(last)
    expect(mounts).toHaveBeenCalledTimes(502)
    expect(getComputedStyle(last).contentVisibility).toBe("auto")
    expect(viewport.scrollWidth).toBe(viewport.clientWidth)
    expect(host.scrollWidth).toBe(280)
    for (const el of host.querySelectorAll("pre,[data-slot=table]"))
      expect(el.scrollWidth).toBeGreaterThan(el.clientWidth)
    viewport.focus()
    const bottom = viewport.scrollTop
    await userEvent.keyboard("{PageUp}")
    await vi.waitFor(() =>
      expect(viewport.scrollTop).toBeLessThan(bottom - 150),
    )
    await settle()
    expect(latest.offsetHeight).toBe(32)
    expect(latest.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      viewport.getBoundingClientRect().bottom,
    )
    await settle()
    const reading = viewport.scrollTop
    const top = last.getBoundingClientRect().top
    append((t) => `${t}\n\n${long}`)
    flush()
    await settle()
    expect(last.getBoundingClientRect().top).toBe(top)
    latest.click()
    await settle()
    expect(viewport.scrollTop).toBe(reading)
    setCancel(false)
    flush()
    latest.focus()
    await userEvent.keyboard("{Enter}")
    await settle()
    await vi.waitFor(() => expect(latest.offsetHeight).toBe(0))
    expect(latest.offsetHeight).toBe(0)
    expect(
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight,
    ).toBeLessThan(2)
    host.querySelector<HTMLButtonElement>("button[aria-label=Stop]")?.click()
    flush()
    expect(running()).toBe(false)
    expect(document.activeElement).toBe(field)
  } finally {
    dispose()
    host.remove()
  }
}, 15000)

test("conversation accessibility", async () => {
  const host = document.body.appendChild(document.createElement("main"))
  const dispose = render(
    () => (
      <>
        <MessageScrollerProvider>
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent>
                <Message from="assistant">
                  <MessageContent>
                    <StreamText text="Example **answer**" />
                  </MessageContent>
                </Message>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
        <Marker>Example</Marker>
        <PromptInput disabled onSubmit={() => {}} />
      </>
    ),
    host,
  )
  try {
    flush()
    await settle()
    expect((await axe.run(host)).violations.map((v) => v.id)).toEqual([])
  } finally {
    dispose()
    host.remove()
  }
})

test("Latest reaches the end from the very top of 500 uneven messages", async () => {
  const host = document.body.appendChild(document.createElement("main"))
  const messages = Array.from({ length: 500 }, (_, i) => ({
    id: String(i),
    text: "Example ".repeat(1 + ((i * 37) % 60)),
  }))
  const dispose = render(
    () => (
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent messages={messages}>
              {(m) => <p>{m().text}</p>}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    ),
    host,
  )
  try {
    flush()
    await settle()
    const viewport = host.querySelector<HTMLElement>("[role=region]")
    const latest = host.querySelector<HTMLButtonElement>(
      "[data-slot=message-scroller-button]",
    )
    assert(viewport && latest)
    const gap = () =>
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
    for (let round = 0; round < 6; round++) {
      viewport.focus()
      await userEvent.keyboard("{Home}")
      await vi.waitFor(() => expect(viewport.scrollTop).toBe(0))
      await settle()
      latest.click()
      await vi.waitFor(() => expect(gap()).toBeLessThan(2), { timeout: 3000 })
      await settle()
      expect(gap()).toBeLessThan(2)
      expect(latest.offsetHeight).toBe(0)
    }
    await userEvent.keyboard("{Home}")
    await settle()
    viewport.focus()
    await userEvent.keyboard("{End}")
    await settle()
    expect(gap()).toBeLessThan(2)
  } finally {
    dispose()
    host.remove()
  }
}, 30000)

test("a sent message comes into view while reading history", async () => {
  const host = document.body.appendChild(document.createElement("main"))
  const [messages, set] = createSignal(
    Array.from({ length: 60 }, (_, i) => ({ id: String(i), mine: false })),
  )
  const dispose = render(
    () => (
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent
              messages={messages()}
              anchor={(m) => m.mine}
            >
              {(m) => <p>Example {m().id}</p>}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
    ),
    host,
  )
  try {
    flush()
    await settle()
    const viewport = host.querySelector<HTMLElement>("[role=region]")
    assert(viewport)
    viewport.focus()
    await userEvent.keyboard("{Home}")
    await settle()
    expect(viewport.scrollTop).toBe(0)
    set((list) => [...list, { id: "reply", mine: false }])
    flush()
    await settle()
    expect(viewport.scrollTop).toBe(0)
    set((list) => [...list, { id: "sent", mine: true }])
    flush()
    await settle()
    const box = host
      .querySelector('[data-message-id="sent"]')
      ?.getBoundingClientRect()
    const view = viewport.getBoundingClientRect()
    assert(box)
    expect(box.top).toBeGreaterThanOrEqual(view.top)
    expect(box.bottom).toBeLessThanOrEqual(view.bottom)
  } finally {
    dispose()
    host.remove()
  }
})
