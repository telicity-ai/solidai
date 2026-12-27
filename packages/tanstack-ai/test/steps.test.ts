import { toolDefinition } from "@tanstack/ai"
import type { ConnectionAdapter, UIMessage } from "@tanstack/ai-client"
import { expect, expectTypeOf, test } from "vitest"
import { createChat, toSteps } from "../src/index"

export function checkTools(connection: ConnectionAdapter) {
  const tool = toolDefinition({
    name: "read",
    description: "Read a file",
    needsApproval: true,
  })
  const chat = createChat({ threadId: "t", connection, tools: [tool] as const })
  expectTypeOf(chat.messages).toEqualTypeOf<
    UIMessage<readonly [typeof tool]>[]
  >()
  expectTypeOf(chat.client.getMessages()).toEqualTypeOf<
    UIMessage<readonly [typeof tool], unknown, undefined, readonly []>[]
  >()
}
test.each([
  ["awaiting-input", "running"],
  ["input-streaming", "running"],
  ["input-complete", "running"],
  ["approval-requested", "waiting"],
  ["approval-responded", "running"],
  ["complete", "done"],
  ["error", "failed"],
])("%s maps to %s", (state, want) => {
  const message = {
    id: "m",
    role: "assistant",
    parts: [
      { type: "tool-call", id: "a", name: "read", state, arguments: "{}" },
    ],
  } as UIMessage
  expect(toSteps(message, { status: "streaming" })[0]?.state).toBe(want)
  expect(toSteps(message, { status: "ready" })[0]?.state).toBe(
    want === "running" ? "stopped" : want,
  )
})
test.each([
  ["denied", "stopped"],
  ["cancelled", "stopped"],
  ["error", "failed"],
  ["complete", "done"],
])("matches %s by call ID", (outcome, state) => {
  const message = {
    id: "m",
    role: "assistant",
    parts: [
      {
        type: "tool-call",
        id: "a",
        name: "read",
        state: "input-complete",
        arguments: "{}",
      },
      {
        type: "tool-result",
        toolCallId: "a",
        outcome,
        state: outcome === "error" ? "error" : "complete",
      },
      { type: "thinking", content: "next" },
    ],
  } as UIMessage
  expect(toSteps(message, { status: "submitted" }).map((s) => s.state)).toEqual(
    [state, "running"],
  )
})
