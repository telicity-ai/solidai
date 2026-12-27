import "~/demo.css"
import { render } from "@solidjs/web"
import { flush } from "solid-js"
import { assert, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { Message, MessageActions, MessageContent } from "./message"

test("keyboard reveals actions without moving the message", async () => {
  const host = document.body.appendChild(document.createElement("div"))
  host.style.cssText = "width:280px;margin-top:100px"
  const dispose = render(
    () => (
      <Message from="user">
        <MessageContent>{"x".repeat(300)}</MessageContent>
        <MessageActions>
          <button type="button">Edit</button>
        </MessageActions>
      </Message>
    ),
    host,
  )
  try {
    flush()
    const actions = host.querySelector("[data-slot=message-actions]")
    assert(actions)
    expect(host.textContent).toContain("You said")
    expect(host.scrollWidth).toBe(280)
    expect(
      host.querySelector("[data-slot=message-content]")?.getBoundingClientRect()
        .width,
    ).toBe(238)
    const height = host.offsetHeight
    expect(getComputedStyle(actions).opacity).toBe("0")
    await userEvent.keyboard("{Tab}")
    await vi.waitFor(() => expect(getComputedStyle(actions).opacity).toBe("1"))
    expect(host.offsetHeight).toBe(height)
  } finally {
    dispose()
    host.remove()
  }
})
