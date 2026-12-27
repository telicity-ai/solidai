import { createRoot, flush } from "solid-js"
import { expect, test } from "vitest"
import { z } from "zod"
import { chat, toolDefinition } from "@tanstack/ai"
import { createChat } from "../src/tanstack"
import { toSteps } from "../src/tanstack-steps"
import { clonePlain } from "../src/clone"
const tick = (n = 80) => new Promise((r) => setTimeout(r, n))
function setup(withClientTool: boolean, count = 1) {
  const ran: unknown[] = []; const calls: any[] = []
  const def = toolDefinition({ name: "migrate", description: "Run it", inputSchema: z.object({ env: z.string() }), needsApproval: true })
  const tool = def.server(async (input) => { ran.push(input); return "ok" })
  const adapter: any = { kind: "text", name: "fake", model: "fake", "~types": {}, structuredOutput: async () => ({}),
    async *chatStream(o: any) { calls.push(o.messages); const base = { threadId: "t", runId: o.runId ?? "r", timestamp: 1, model: "fake" }
      yield { type: "RUN_STARTED", ...base }
      if (o.messages.some((m: any) => m.role === "tool")) {
        yield { type: "TEXT_MESSAGE_START", messageId: "m2", role: "assistant", ...base }; yield { type: "TEXT_MESSAGE_CONTENT", messageId: "m2", delta: "Finished", ...base }; yield { type: "TEXT_MESSAGE_END", messageId: "m2", ...base }
        yield { type: "RUN_FINISHED", finishReason: "stop", ...base }
      } else {
        for (let i = 1; i <= count; i++) {
          yield { type: "TOOL_CALL_START", toolCallId: "c" + i, toolCallName: "migrate", toolName: "migrate", index: i - 1, ...base }; yield { type: "TOOL_CALL_ARGS", toolCallId: "c" + i, delta: '{"env":"staging"}', ...base }; yield { type: "TOOL_CALL_END", toolCallId: "c" + i, toolName: "migrate", ...base }
        }
        yield { type: "RUN_FINISHED", finishReason: "tool_calls", ...base }
      } } }
  const connection: any = { connect: (messages: any, _d: any, _s: any, ctx: any) =>
    chat({ adapter, messages, tools: [tool], threadId: ctx.threadId, runId: ctx.runId, parentRunId: ctx.parentRunId, resume: ctx.resume } as any) }
  let c!: ReturnType<typeof createChat>
  const dispose = createRoot((d) => { c = createChat({ threadId: "t", connection, ...(withClientTool ? { tools: [def] } : {}) } as any); return d })
  const steps = () => c.messages.flatMap((m) => toSteps(m, { status: c.status() }))
  return { c, ran, calls, steps, dispose }
}
for (const known of [true, false]) for (const ok of [true, false]) test(`approval, tool known to client: ${known}, approve: ${ok}`, async () => {
  const { c, ran, steps, dispose } = setup(known)
  flush(); await tick(); await c.sendMessage("go"); await tick(); flush()
  expect(c.error()).toBeUndefined()
  expect(steps()).toHaveLength(1); expect(steps()[0]).toMatchObject({ id: "c1", state: "waiting", input: { env: "staging" } })
  expect(ran).toEqual([])
  expect(c.respond(steps()[0]!.request!.id, ok)).toBe(true); await tick(200); flush()
  expect(c.error()).toBeUndefined()
  expect(ran).toEqual(ok ? [{ env: "staging" }] : [])
  expect(steps()[0]).toMatchObject({ state: ok ? "done" : "stopped", request: { answer: ok ? "approved" : "denied" } })
  expect(JSON.stringify(c.messages)).toContain("Finished")
  expect(c.respond("gone", true)).toBe(false); dispose()
})
test("subagent with stop() survives the copy", () => {
  const stop = () => {}
  const m: any = { id: "m", role: "assistant", parts: [{ type: "subagent", subagent: { id: "s", name: "Reader", status: "suspended", stop, messages: [{ id: "k", role: "assistant", parts: [{ type: "tool-call", id: "x", name: "read", arguments: "{", state: "approval-requested", approval: { id: "p", needsApproval: true } }] }] } }] }
  expect(() => structuredClone(m)).toThrow()
  const copy = clonePlain(m); expect(copy).toEqual(m); expect(copy).not.toBe(m); expect(copy.parts[0].subagent.stop).toBe(stop)
  expect(toSteps(copy, { status: "ready" })).toMatchObject([{ kind: "subagent", state: "waiting", title: "Reader", steps: [{ state: "waiting", request: { id: "p" } }] }])
})
test("two approvals: the first answer shows at once and cannot be changed", async () => {
  const { c, ran, steps, dispose } = setup(true, 2); const states = () => { flush(); return steps().map((s) => s.state) }
  flush(); await tick(); await c.sendMessage("go"); await tick(); expect(states()).toEqual(["waiting", "waiting"])
  expect(c.blocked()).toBe(true); await expect(c.sendMessage("more")).rejects.toThrow(/pending interrupts/)
  const [a, b] = steps().map((s) => s.request!.id)
  expect(c.respond(a!, true)).toBe(true); await tick(); expect(states()).toEqual(["queued", "waiting"]); expect(ran).toEqual([])
  expect(steps()[0]!.request!.answer).toBe("approved"); expect(c.respond(a!, false)).toBe(false)
  expect(c.respond(b!, false)).toBe(true); await tick(200); expect(states()).toEqual(["done", "stopped"]); expect(ran).toHaveLength(1)
  expect(c.blocked()).toBe(false); dispose()
})
