import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { expect, test, vi } from "vitest"
import { Approval, ApprovalTitle } from "./approval"

test("a stale rejection cannot unlock another request, including after a successful promise", async () => {
  const host = document.createElement("div")
  document.body.append(host)
  const [id, set] = createSignal("first")
  let reject!: () => void
  const send = vi
    .fn()
    .mockReturnValueOnce(
      new Promise<void>((_, fail) => {
        reject = fail
      }),
    )
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined)
  const dispose = render(
    () => (
      <Approval
        request={{ id: id() }}
        state="waiting"
        onClick={(e) => {
          if (e.shiftKey) e.preventDefault()
        }}
        onRespond={send}
      >
        <ApprovalTitle>Example</ApprovalTitle>
      </Approval>
    ),
    host,
  )
  flush()
  const approve = host.querySelector<HTMLButtonElement>(
    "[data-response=approve]",
  )
  if (!approve) throw Error("Missing approval")
  approve.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      shiftKey: true,
    }),
  )
  expect(send).not.toHaveBeenCalled()
  approve.click()
  approve.click()
  flush()
  expect(approve.disabled).toBe(true)
  set("second")
  flush()
  expect(approve.disabled).toBe(false)
  approve.click()
  await Promise.resolve()
  flush()
  expect(host.querySelector("[role=alert]")?.hasAttribute("inert")).toBe(false)
  approve.click()
  reject()
  await Promise.resolve()
  flush()
  expect(approve.disabled).toBe(true)
  expect(send).toHaveBeenCalledTimes(3)
  dispose()
  host.remove()
})
