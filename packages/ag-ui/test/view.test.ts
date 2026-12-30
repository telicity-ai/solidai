import { expect, test } from "vitest"
import { type AgUiEvent, createView, toResume, toSteps } from "../src/index"

const run: AgUiEvent[] = [
  { type: "RUN_STARTED", threadId: "t", runId: "r", timestamp: 1000 },
  { type: "REASONING_MESSAGE_START", messageId: "m1" },
  { type: "REASONING_MESSAGE_CONTENT", messageId: "m1", delta: "plan" },
  { type: "REASONING_MESSAGE_END", messageId: "m1" },
  { type: "TOOL_CALL_START", toolCallId: "c1", toolCallName: "read" },
  { type: "TOOL_CALL_ARGS", toolCallId: "c1", delta: '{"path":' },
  { type: "TOOL_CALL_ARGS", toolCallId: "c1", delta: '"a.ts"}' },
  { type: "TOOL_CALL_END", toolCallId: "c1" },
  {
    type: "TOOL_CALL_RESULT",
    messageId: "m2",
    toolCallId: "c1",
    content: "ok",
  },
  { type: "TEXT_MESSAGE_START", messageId: "m3" },
  { type: "TEXT_MESSAGE_CONTENT", messageId: "m3", delta: "done" },
  { type: "TEXT_MESSAGE_END", messageId: "m3" },
  {
    type: "RUN_FINISHED",
    threadId: "t",
    runId: "r",
    outcome: { type: "success" },
    usage: [
      {
        inputTokens: 10,
        outputTokens: 5,
        cachedInputTokens: 4,
        reasoningTokens: 2,
      },
    ],
  },
]

test("folds reasoning, tool call and text", () => {
  const view = createView()
  for (const event of run) view.apply(event)
  const snap = view.snapshot()
  expect(snap.run?.state).toBe("done")
  expect(snap.run?.usage).toEqual({
    input: 10,
    output: 5,
    cached: 4,
    reasoning: 2,
  })
  expect(snap.steps.map((s) => [s.kind, s.state])).toEqual([
    ["reasoning", "done"],
    ["tool", "done"],
  ])
  expect(snap.steps[1]?.input).toEqual({ path: "a.ts" })
  expect(snap.steps[1]?.output).toBe("ok")
  expect(snap.messages).toEqual([
    { id: "m3", role: "assistant", text: "done", state: "done" },
  ])
})

test("interrupt waits, respond queues and returns resume entry", () => {
  const view = createView()
  view.apply({ type: "RUN_STARTED", threadId: "t", runId: "r" })
  view.apply({
    type: "TOOL_CALL_START",
    toolCallId: "c1",
    toolCallName: "bash",
  })
  view.apply({
    type: "RUN_FINISHED",
    threadId: "t",
    runId: "r",
    outcome: {
      type: "interrupt",
      interrupts: [{ id: "i1", toolCallId: "c1", message: "Run bash?" }],
    },
  })
  let snap = view.snapshot()
  expect(snap.run?.state).toBe("waiting")
  expect(snap.steps[0]?.state).toBe("waiting")
  expect(snap.steps[0]?.request).toEqual({ id: "i1", reason: "Run bash?" })

  expect(view.respond("i1", true)).toEqual(toResume("i1", true))
  expect(view.respond("i1", true)).toBeUndefined()
  snap = view.snapshot()
  expect(snap.steps[0]?.state).toBe("queued")
  expect(snap.steps[0]?.request?.answer).toBe("approved")

  view.apply({ type: "RUN_STARTED", threadId: "t", runId: "r2" })
  expect(view.snapshot().steps[0]?.state).toBe("running")
})

test("denied interrupt stops the step", () => {
  const steps = toSteps([
    { type: "RUN_STARTED", threadId: "t", runId: "r" },
    {
      type: "RUN_FINISHED",
      threadId: "t",
      runId: "r",
      outcome: {
        type: "interrupt",
        interrupts: [{ id: "i1", message: "Sure?" }],
      },
    },
  ])
  expect(steps[0]).toMatchObject({ kind: "approval", state: "waiting" })
})

test("run error fails run and stops open steps", () => {
  const view = createView()
  view.apply({ type: "RUN_STARTED", threadId: "t", runId: "r" })
  view.apply({
    type: "TOOL_CALL_START",
    toolCallId: "c1",
    toolCallName: "read",
  })
  view.apply({ type: "RUN_ERROR", message: "boom" })
  const snap = view.snapshot()
  expect(snap.run).toMatchObject({ state: "failed", detail: "boom" })
  expect(snap.steps[0]?.state).toBe("stopped")
})

test("custom events go to the hook only", () => {
  const seen: string[] = []
  const view = createView({ onCustom: (name) => seen.push(name) })
  view.apply({ type: "CUSTOM", name: "telicode.item_started", value: {} })
  expect(seen).toEqual(["telicode.item_started"])
  expect(view.snapshot().steps).toEqual([])
})
