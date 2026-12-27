import {
  type ChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
  type UIMessageChunk,
} from "ai"
import { createEffect, createRoot, flush } from "solid-js"
import { expect, test } from "vitest"
import { createChat, toSources, toSteps } from "../src/index"

const tick = (n = 30) => new Promise((r) => setTimeout(r, n))
function transport(
  rounds: UIMessageChunk[][],
  sent: any[] = [],
): ChatTransport<UIMessage> {
  let n = 0
  return {
    async sendMessages(o) {
      sent.push(structuredClone(JSON.parse(JSON.stringify(o.messages))))
      const chunks = rounds[n++] ?? []
      return new ReadableStream({
        async start(c) {
          for (const x of chunks) {
            c.enqueue(x)
            await tick(2)
          }
          c.close()
        },
      })
    },
    async reconnectToStream() {
      return null
    },
  }
}
const text: UIMessageChunk[] = [
  { type: "start", messageId: "a1" },
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta: "Hel" },
  { type: "text-delta", id: "t", delta: "lo" },
  { type: "text-end", id: "t" },
  { type: "finish" },
]
const ask: UIMessageChunk[] = [
  { type: "start", messageId: "a1" },
  { type: "tool-input-start", toolCallId: "c1", toolName: "migrate" },
  {
    type: "tool-input-available",
    toolCallId: "c1",
    toolName: "migrate",
    input: { env: "staging" },
  },
  { type: "tool-approval-request", approvalId: "p1", toolCallId: "c1" } as any,
  { type: "finish" },
]

test("streams text in place and keeps message identity", async () => {
  const sent: any[] = []
  const seen: string[] = []
  let user = 0
  await createRoot(async () => {
    const c = createChat({ transport: transport([text], sent) })
    createEffect(
      () => (c.messages[1]?.parts[0] as any)?.text,
      (v) => {
        if (v) seen.push(v)
      },
    )
    createEffect(
      () => (c.messages[0]?.parts[0] as any)?.text,
      (v) => {
        if (v) user++
      },
    )
    await c.sendMessage({ text: "hi" })
    flush()
    await tick()
    expect(sent[0][0].parts[0].text).toBe("hi")
    expect(seen).toEqual(["Hel", "Hello"])
    expect(user).toBe(1)
    expect(c.status()).toBe("ready")
    expect(c.messages.length).toBe(2)
  })
})
test("approval round trip", async () => {
  await createRoot(async () => {
    const c = createChat({ transport: transport([ask]) })
    await c.sendMessage({ text: "go" })
    await tick()
    const part = () =>
      c.messages[1]!.parts.find((p: any) => p.toolCallId === "c1") as any
    expect(part().state).toBe("approval-requested")
    await c.respond("p1", false, "not now")
    flush()
    expect(part().state).toBe("approval-responded")
    expect(part().approval.approved).toBe(false)
  })
})
test("approving continues the run", async () => {
  const sent: any[] = []
  await createRoot(async () => {
    const finish: UIMessageChunk[] = [
      { type: "start", messageId: "a1" },
      { type: "tool-output-available", toolCallId: "c1", output: "ok" },
      ...text.slice(1),
    ]
    const c = createChat({
      transport: transport([ask, finish], sent),
      sendAutomaticallyWhen:
        lastAssistantMessageIsCompleteWithApprovalResponses,
    })
    await c.sendMessage({ text: "go" })
    await tick()
    expect(toSteps(c.messages[1]!, { status: c.status() })[0]).toMatchObject({
      state: "waiting",
      request: { id: "p1" },
    })
    await c.respond("p1", true)
    await tick(60)
    flush()
    expect(sent).toHaveLength(2)
    expect(
      sent[1].at(-1).parts.find((p: any) => p.toolCallId === "c1").approval,
    ).toMatchObject({ id: "p1", approved: true })
    expect(toSteps(c.messages[1]!, { status: c.status() })[0]).toMatchObject({
      state: "done",
      output: "ok",
      request: { answer: "approved" },
    })
    expect(c.messages).toHaveLength(2)
    expect(c.status()).toBe("ready")
  })
})
test("a send during a reply waits, and stop ends the only request", async () => {
  const signals: AbortSignal[] = []
  await createRoot(async () => {
    const c = createChat({
      transport: {
        async reconnectToStream() {
          return null
        },
        async sendMessages(o: any) {
          signals.push(o.abortSignal)
          return new ReadableStream({
            async start(ctl) {
              ctl.enqueue(text[0]!)
              ctl.enqueue(text[1]!)
              ctl.enqueue(text[2]!)
              o.abortSignal.addEventListener("abort", () =>
                ctl.error(new DOMException("stop", "AbortError")),
              )
            },
          })
        },
      },
    })
    void c.sendMessage({ text: "one" })
    await tick()
    void c.sendMessage({ text: "two" })
    await tick()
    flush()
    expect(signals).toHaveLength(1)
    expect(c.queue().map((m: any) => m.parts[0].text)).toEqual(["two"])
    await c.stop()
    await tick()
    flush()
    expect(signals.map((s) => s.aborted)).toEqual([true])
    expect(c.status()).toBe("ready")
    c.removeQueued(c.queue()[0]!.id)
    flush()
    expect(c.queue()).toEqual([])
  })
})
test("two approvals: the first answer shows at once and cannot be changed", async () => {
  const two: UIMessageChunk[] = [
    ask[0]!,
    ...["1", "2"].flatMap(
      (n) =>
        [
          {
            type: "tool-input-available",
            toolCallId: "c" + n,
            toolName: "migrate",
            input: {},
          },
          {
            type: "tool-approval-request",
            approvalId: "p" + n,
            toolCallId: "c" + n,
          },
        ] as UIMessageChunk[],
    ),
    { type: "finish" },
  ]
  // The reply must settle both calls. If it did not, sendAutomaticallyWhen would stay true and send forever.
  const settled: UIMessageChunk[] = [
    text[0]!,
    { type: "tool-output-available", toolCallId: "c1", output: "ok" },
    { type: "tool-output-denied", toolCallId: "c2" },
    ...text.slice(1),
  ]
  const sent: any[] = []
  await createRoot(async () => {
    const c = createChat({
      transport: transport([two, settled], sent),
      sendAutomaticallyWhen:
        lastAssistantMessageIsCompleteWithApprovalResponses,
    })
    const states = () => {
      flush()
      return toSteps(c.messages[1]!, { status: c.status() }).map((s) => s.state)
    }
    await c.sendMessage({ text: "go" })
    await tick()
    expect(states()).toEqual(["waiting", "waiting"])
    expect(c.respond("p1", true)).toBe(true)
    await tick()
    expect(states()).toEqual(["queued", "waiting"])
    expect(sent).toHaveLength(1)
    expect(c.respond("p1", false)).toBe(false)
    expect(c.respond("c1", true)).toBe(false)
    expect(c.respond("p2", false)).toBe(true)
    await tick(60)
    expect(states()).toEqual(["done", "stopped"])
    expect(sent).toHaveLength(2)
  })
})
test("reasoning steps never share an id, and automatic approvals say so", () => {
  const m: any = {
    id: "m",
    role: "assistant",
    parts: [
      { type: "reasoning", id: "0", text: "a", state: "done" },
      { type: "reasoning", id: "0", text: "b", state: "done" },
      {
        type: "dynamic-tool",
        toolName: "x",
        toolCallId: "c",
        input: {},
        state: "output-available",
        output: 1,
        approval: { id: "p", approved: true, isAutomatic: true },
      },
    ],
  }
  const steps = toSteps(m, { status: "ready" })
  expect(new Set(steps.map((s) => s.id)).size).toBe(3)
  expect(steps[2]!.request).toMatchObject({
    automatic: true,
    answer: "approved",
  })
})
const m = (p: any) => ({ id: "a", role: "assistant", parts: [p] }) as any
const base = {
  type: "dynamic-tool",
  toolName: "migrate",
  toolCallId: "c",
  input: {},
}
test.each([
  ["input-streaming", {}, "running"],
  ["input-available", {}, "running"],
  ["approval-requested", { approval: { id: "p" } }, "waiting"],
  [
    "approval-requested",
    { approval: { id: "p", isAutomatic: true } },
    "running",
  ],
  ["approval-responded", { approval: { id: "p", approved: true } }, "running"],
  ["approval-responded", { approval: { id: "p", approved: false } }, "stopped"],
  ["output-available", {}, "done"],
  ["output-available", { preliminary: true }, "running"],
  ["output-error", { errorText: "x" }, "failed"],
  ["output-denied", { approval: { id: "p", approved: false } }, "stopped"],
])("%s %j -> %s", (state, extra, want) => {
  expect(
    toSteps(m({ ...base, state, ...extra }), { status: "streaming" })[0]!.state,
  ).toBe(want)
})
test("interrupted call is stopped; waiting survives a finished stream", () => {
  expect(
    toSteps(m({ ...base, state: "input-available" }), { status: "ready" })[0]!
      .state,
  ).toBe("stopped")
  expect(
    toSteps(
      m({ ...base, state: "approval-requested", approval: { id: "p" } }),
      { status: "ready" },
    )[0]!.state,
  ).toBe("waiting")
})
test("stops automatic sends without progress", async () => {
  const sent: unknown[] = []
  const errors: Error[] = []
  const dispose = createRoot((d) => {
    const c = createChat({
      transport: transport([ask, [], [], text], sent),
      sendAutomaticallyWhen:
        lastAssistantMessageIsCompleteWithApprovalResponses,
      onError: (e) => errors.push(e),
    })
    return { d, c }
  })
  const { c, d } = dispose
  await c.sendMessage({ text: "start" })
  expect(c.respond("p1", true)).toBe(true)
  expect(c.respond("p1", false)).toBe(false)
  await expect.poll(() => c.status()).toBe("error")
  expect(c.error()?.message).toContain("without progress")
  expect(errors).toEqual([c.error()])
  expect(sent).toHaveLength(3)
  // The unanswered call is still in the reply, so replacing the reply is the way out.
  await c.regenerate()
  flush()
  expect(c.status()).toBe("ready")
  expect(c.error()).toBeUndefined()
  d()
})
test("exposes connection failures", async () => {
  const { c, d } = createRoot((d) => ({
    d,
    c: createChat({
      transport: {
        ...transport([]),
        async sendMessages() {
          throw Error("offline")
        },
      },
    }),
  }))
  await c.sendMessage({ text: "go" })
  flush()
  expect(c.status()).toBe("error")
  expect(c.error()?.message).toBe("offline")
  d()
})
test("disposal aborts the transport", async () => {
  let signal: AbortSignal | undefined
  const { c, d } = createRoot((d) => ({
    d,
    c: createChat({
      transport: {
        ...transport([]),
        async sendMessages(o) {
          signal = o.abortSignal
          return new ReadableStream({
            start(controller) {
              signal?.addEventListener("abort", () => controller.close())
            },
          })
        },
      },
    }),
  }))
  const sending = c.sendMessage({ text: "go" })
  await tick()
  d()
  await sending
  expect(signal?.aborted).toBe(true)
})
test("collects citations in order", () => {
  expect(
    toSources({
      id: "m",
      role: "assistant",
      parts: [
        { type: "source-url", sourceId: "u", url: "https://example.com" },
        { type: "text", text: "a" },
        {
          type: "source-document",
          sourceId: "d",
          title: "Notes",
          mediaType: "text/plain",
        },
      ],
    }),
  ).toEqual([
    {
      id: "u",
      title: "https://example.com",
      url: "https://example.com",
      kind: "web",
    },
    { id: "d", title: "Notes", kind: "file" },
  ])
})
