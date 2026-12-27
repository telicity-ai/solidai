import { createRoot, createSignal, flush } from "solid-js"
import { render } from "@solidjs/web"
import { expect, test, vi } from "vitest"
import { toSteps } from "../src/ai-sdk-steps"
import { createChat } from "../src/tanstack"
import { Approval } from "./approval"
import type { StepState } from "../src/core"
const tick = (n = 40) => new Promise((r) => setTimeout(r, n))
const m = (p: any) => ({ id: "a", role: "assistant", parts: [p] }) as any
const base = { type: "dynamic-tool", toolName: "migrate", toolCallId: "c", input: {} }
test.each([
  ["input-streaming", {}, "running"], ["input-available", {}, "running"],
  ["approval-requested", { approval: { id: "p" } }, "waiting"], ["approval-requested", { approval: { id: "p", isAutomatic: true } }, "running"],
  ["approval-responded", { approval: { id: "p", approved: true } }, "running"], ["approval-responded", { approval: { id: "p", approved: false } }, "stopped"],
  ["output-available", {}, "done"], ["output-available", { preliminary: true }, "running"], ["output-error", { errorText: "x" }, "failed"], ["output-denied", { approval: { id: "p", approved: false } }, "stopped"],
])("%s %j -> %s", (state, extra, want) => { expect(toSteps(m({ ...base, state, ...extra }), { status: "streaming" })[0]!.state).toBe(want) })
test("interrupted call is stopped; waiting survives a finished stream", () => {
  expect(toSteps(m({ ...base, state: "input-available" }), { status: "ready" })[0]!.state).toBe("stopped")
  expect(toSteps(m({ ...base, state: "approval-requested", approval: { id: "p" } }), { status: "ready" })[0]!.state).toBe("waiting")
})
test("tanstack adapter follows the client", async () => {
  let c: any; const dispose = createRoot((d) => {
    c = createChat({ threadId: "t", connection: { async *connect() {
      yield { type: "RUN_STARTED", runId: "r", threadId: "t", timestamp: 1 } as any
      yield { type: "TEXT_MESSAGE_START", messageId: "m1", role: "assistant", timestamp: 1 } as any
      yield { type: "TEXT_MESSAGE_CONTENT", messageId: "m1", delta: "Hello", timestamp: 1 } as any
      yield { type: "TEXT_MESSAGE_END", messageId: "m1", timestamp: 1 } as any
      yield { type: "RUN_FINISHED", runId: "r", threadId: "t", timestamp: 1 } as any } } } as any); return d })
  flush(); await tick(); await c.sendMessage("hi"); await tick(); flush()
  expect(c.messages.map((x: any) => [x.role, x.parts.map((p: any) => p.content ?? p.text).join("")])).toEqual([["user", "hi"], ["assistant", "Hello"]])
  expect(c.status()).toBe("ready"); dispose()
})
test("approval renders and answers", async () => {
  const el = document.body.appendChild(document.createElement("div")); const onRespond = vi.fn()
  const [state, setState] = createSignal<StepState>("waiting")
  const dispose = render(() => <Approval state={state()} onRespond={onRespond}>Run it?</Approval>, el)
  await tick(); const b = el.querySelectorAll("button"); expect(b.length).toBe(2); b[1]!.click(); expect(onRespond).toHaveBeenCalledWith(true)
  setState("done"); flush(); expect(el.querySelectorAll("button").length).toBe(0); expect(el.querySelector("[data-slot]")!.className).toBe("card"); dispose()
})
