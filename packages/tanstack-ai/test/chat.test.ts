import { chat, defineAgent, toolDefinition } from "@tanstack/ai"
import { createRoot, flush } from "solid-js"
import { expect, test, vi } from "vitest"
import { expectWarning } from "../../../test/setup"
import { clonePlain } from "../src/clone"
import { createChat, toSteps } from "../src/index"

const tick = (n = 80) => new Promise((r) => setTimeout(r, n))
function setup(
  withClientTool: boolean,
  count = 1,
  mode: "normal" | "nested" | "offline" = "normal",
  persistence?: import("@tanstack/ai-client").ChatClientPersistence,
  failAt = 0,
) {
  const ran: unknown[] = []
  const calls: any[] = []
  const def = toolDefinition({
    name: "migrate",
    description: "Run it",
    inputSchema: { type: "object", properties: { env: { type: "string" } } },
    needsApproval: true,
  })
  const tool = def.server(async (input) => {
    ran.push(input)
    return "ok"
  })
  const adapter: any = {
    kind: "text",
    name: "fake",
    model: "fake",
    "~types": {},
    structuredOutput: async () => ({}),
    async *chatStream(o: any) {
      calls.push(o.messages)
      const base = {
        threadId: "t",
        runId: o.runId ?? "r",
        timestamp: 1,
        model: "fake",
      }
      yield { type: "RUN_STARTED", ...base }
      if (calls.length === failAt) throw Error("fell over")
      if (calls.length > 1 || o.messages.some((m: any) => m.role === "tool")) {
        yield {
          type: "TEXT_MESSAGE_START",
          messageId: "m2",
          role: "assistant",
          ...base,
        }
        yield {
          type: "TEXT_MESSAGE_CONTENT",
          messageId: "m2",
          delta: "Finished",
          ...base,
        }
        yield { type: "TEXT_MESSAGE_END", messageId: "m2", ...base }
        yield { type: "RUN_FINISHED", finishReason: "stop", ...base }
      } else {
        for (let i = 1; i <= count; i++) {
          yield {
            type: "TOOL_CALL_START",
            toolCallId: "c" + i,
            toolCallName: "migrate",
            toolName: "migrate",
            index: i - 1,
            ...base,
          }
          yield {
            type: "TOOL_CALL_ARGS",
            toolCallId: "c" + i,
            delta: '{"env":"staging"}',
            ...base,
          }
          yield {
            type: "TOOL_CALL_END",
            toolCallId: "c" + i,
            toolName: "migrate",
            ...base,
          }
        }
        yield { type: "RUN_FINISHED", finishReason: "tool_calls", ...base }
      }
    },
  }
  const child = defineAgent({
    name: "worker",
    description: "Run tool",
    run: (ctx) =>
      chat({
        adapter,
        tools: [tool],
        messages: ctx.messages,
        threadId: ctx.threadId,
        runId: ctx.runId,
        parentRunId: ctx.parentRunId,
        subagentRunId: ctx.subagentRunId,
        resume: ctx.resume,
      } as any),
  })
  const sent: string[] = []
  let failed = false
  const connection: any = {
    connect: (messages: any, _d: any, _s: any, ctx: any) => {
      sent.push(JSON.stringify(messages.at(-1)))
      if (mode === "offline" && ctx.resume && !failed) {
        failed = true
        throw Error("offline")
      }
      return chat({
        adapter,
        subagents:
          mode === "nested"
            ? { agents: [child], router: () => "worker" }
            : undefined,
        messages,
        tools: [tool],
        threadId: ctx.threadId,
        runId: ctx.runId,
        parentRunId: ctx.parentRunId,
        resume: ctx.resume,
      } as any)
    },
  }
  let c!: import("../src/index").Chat
  const dispose = createRoot((d) => {
    c = createChat({
      threadId: "t",
      connection,
      persistence,
      ...(withClientTool ? { tools: [def] } : {}),
    } as any)
    return d
  })
  const steps = () =>
    c.messages.flatMap((m) => toSteps(m, { status: c.status() }))
  return { c, sent, ran, calls, steps, dispose }
}
for (const known of [true, false])
  for (const ok of [true, false])
    test(`approval, tool known to client: ${known}, approve: ${ok}`, async () => {
      const { c, ran, steps, dispose } = setup(known)
      flush()
      await tick()
      await c.sendMessage("go")
      await tick()
      flush()
      expect(c.error()).toBeUndefined()
      expect(steps()).toHaveLength(1)
      expect(steps()[0]).toMatchObject({
        id: "c1",
        state: "waiting",
        input: { env: "staging" },
      })
      expect(ran).toEqual([])
      expect(c.respond(steps()[0]!.request!.id, ok)).toBe(true)
      await tick(200)
      flush()
      expect(c.error()).toBeUndefined()
      expect(ran).toEqual(ok ? [{ env: "staging" }] : [])
      expect(steps()[0]).toMatchObject({
        state: ok ? "done" : "stopped",
        request: { answer: ok ? "approved" : "denied" },
      })
      expect(JSON.stringify(c.messages)).toContain("Finished")
      expect(c.respond("gone", true)).toBe(false)
      dispose()
    })
test("subagent with stop() survives the copy", () => {
  const stop = () => {}
  const m: any = {
    id: "m",
    role: "assistant",
    parts: [
      {
        type: "subagent",
        subagent: {
          id: "s",
          name: "Reader",
          status: "suspended",
          stop,
          messages: [
            {
              id: "k",
              role: "assistant",
              parts: [
                {
                  type: "tool-call",
                  id: "x",
                  name: "read",
                  arguments: "{",
                  state: "approval-requested",
                  approval: { id: "p", needsApproval: true },
                },
              ],
            },
          ],
        },
      },
    ],
  }
  expect(() => structuredClone(m)).toThrow()
  const copy = clonePlain(m)
  expect(copy).toEqual(m)
  expect(copy).not.toBe(m)
  expect(copy.parts[0].subagent.stop).toBe(stop)
  expect(toSteps(copy, { status: "ready" })).toMatchObject([
    {
      kind: "subagent",
      state: "waiting",
      title: "Reader",
      steps: [{ state: "waiting", request: { id: "p" } }],
    },
  ])
})
test("two approvals: the first answer shows at once and cannot be changed", async () => {
  const { c, ran, steps, dispose } = setup(true, 2)
  const states = () => {
    flush()
    return steps().map((s) => s.state)
  }
  flush()
  await tick()
  await c.sendMessage("go")
  await tick()
  expect(states()).toEqual(["waiting", "waiting"])
  expect(c.blocked()).toBe(true)
  await c.sendMessage("more")
  flush()
  expect(c.queue()[0]?.content).toBe("more")
  c.removeQueued(c.queue()[0]!.id)
  const [a, b] = steps().map((s) => s.request!.id)
  expect(c.respond(a!, true)).toBe(true)
  await tick()
  expect(states()).toEqual(["queued", "waiting"])
  expect(ran).toEqual([])
  expect(steps()[0]!.request!.answer).toBe("approved")
  expect(c.respond(a!, false)).toBe(false)
  expect(c.respond(b!, false)).toBe(true)
  await tick(200)
  expect(states()).toEqual(["done", "stopped"])
  expect(ran).toHaveLength(1)
  expect(c.blocked()).toBe(false)
  dispose()
})
for (const mode of ["nested", "offline"] as const)
  test(mode, async () => {
    const { c, steps, dispose, ran } = setup(false, 1, mode)
    try {
      flush()
      await c.sendMessage("go")
      await tick()
      flush()
      expect(c.blocked()).toBe(true)
      const id = (mode === "nested" ? steps()[0]?.steps?.[0] : steps()[0])
        ?.request?.id
      expect(id).toBeTruthy()
      expect(c.respond(id!, true)).toBe(true)
      await tick()
      flush()
      if (mode === "nested") expect(steps()[0]?.steps?.[0]?.state).toBe("done")
      if (mode === "offline") {
        expect(c.error()?.message).toBe("offline")
        expect(steps()[0]?.state).toBe("waiting")
        expect(c.respond(id!, true)).toBe(true)
        await tick()
        flush()
      }
      expect(ran).toHaveLength(1)
    } finally {
      dispose()
    }
  })
test("hold until all answers, cancel one and deliver in order", async () => {
  const { c, steps, sent, dispose } = setup(false, 2)
  try {
    flush()
    await c.sendMessage("original prompt")
    flush()
    expect(sent[0]).toContain("original prompt")
    for (const input of ["first queued", "remove me", "second queued"])
      await c.sendMessage(input)
    flush()
    expect(c.queue().map((m) => m.content)).toEqual([
      "first queued",
      "remove me",
      "second queued",
    ])
    c.removeQueued(c.queue()[1]!.id)
    const ids = steps().map((s) => s.request!.id)
    c.respond(ids[0]!, true)
    await tick()
    expect(sent).toHaveLength(1)
    c.respond(ids[1]!, false)
    await expect.poll(() => sent.length).toBe(4)
    expect(sent[2]).toContain("first queued")
    expect(sent[3]).toContain("second queued")
    expect(c.queue()).toEqual([])
  } finally {
    dispose()
  }
})
test("a held send that fails keeps the rest until the next send", async () => {
  expectWarning(/chat run failed/)
  const { c, steps, sent, dispose } = setup(false, 1, "normal", undefined, 3)
  try {
    flush()
    await c.sendMessage("go")
    flush()
    await c.sendMessage("one")
    await c.sendMessage("two")
    c.respond(steps()[0]!.request!.id, true)
    await expect.poll(() => c.client.getSnapshot().status).toBe("error")
    await tick()
    flush()
    expect(sent).toHaveLength(3)
    expect(c.queue().map((m) => m.content)).toEqual(["two"])
    await c.sendMessage("three")
    await expect.poll(() => sent.length).toBe(5)
    expect(sent[3]).toContain("two")
    expect(sent[4]).toContain("three")
    await tick()
    flush()
    expect(c.status()).toBe("ready")
    expect(c.queue()).toEqual([])
  } finally {
    dispose()
  }
})
test("holding a send does not need a secure context", async () => {
  const { c, dispose } = setup(false)
  flush()
  await c.sendMessage("go")
  flush()
  vi.stubGlobal("crypto", {})
  try {
    await c.sendMessage("held")
    flush()
    expect(c.queue()).toHaveLength(1)
  } finally {
    vi.unstubAllGlobals()
    dispose()
  }
})
test("stop discards approval queue", async () => {
  const { c, steps, sent, dispose } = setup(false)
  flush()
  await c.sendMessage("go")
  flush()
  await c.sendMessage("never")
  c.stop()
  flush()
  expect(c.queue()).toEqual([])
  c.respond(steps()[0]!.request!.id, true)
  await tick()
  expect(sent.join("")).not.toContain("never")
  dispose()
})
test("persistence restores an interrupted run on remount", async () => {
  let record: import("@tanstack/ai-client").ChatPersistedState | undefined
  const storage: import("@tanstack/ai-client").ChatClientPersistence = {
    getItem: () => record,
    setItem: (_, value) => {
      record = structuredClone(value)
    },
    removeItem: () => {
      record = undefined
    },
  }
  const first = setup(false, 1, "normal", storage)
  flush()
  await first.c.sendMessage("go")
  await expect.poll(() => record?.resume).toBeDefined()
  first.dispose()
  const { c, steps, dispose, ran } = setup(false, 1, "normal", storage)
  try {
    flush()
    await tick()
    expect(c.blocked()).toBe(true)
    expect(c.respond(steps()[0]!.request!.id, true)).toBe(true)
    await expect.poll(() => ran.length).toBe(1)
  } finally {
    dispose()
  }
})
