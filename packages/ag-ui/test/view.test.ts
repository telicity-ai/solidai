import { expect, test } from "vitest"
import {
  type AgUiEvent,
  createView,
  type Interrupt,
  type RunOutcome,
  toResume,
  toSteps,
} from "../src/index"

const started = (runId: string): AgUiEvent => ({
  type: "RUN_STARTED",
  threadId: "t",
  runId,
})
const finished = (outcome: RunOutcome): AgUiEvent => ({
  type: "RUN_FINISHED",
  threadId: "t",
  runId: "r",
  outcome,
})
const interrupted = (...interrupts: Interrupt[]) =>
  finished({ type: "interrupt", interrupts })
const toolCall = (toolCallId: string): AgUiEvent => ({
  type: "TOOL_CALL_START",
  toolCallId,
  toolCallName: "bash",
})
const suspended = (...interruptIds: string[]): AgUiEvent => ({
  type: "SUBAGENT_FINISHED",
  subagentRunId: "s1",
  outcome: { type: "suspended", interruptIds },
})

function viewOf(...events: AgUiEvent[]) {
  const view = createView()
  for (const event of events) view.apply(event)
  return view
}
const states = (view: ReturnType<typeof createView>) =>
  Object.fromEntries(view.snapshot().steps.map((s) => [s.id, s.state]))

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
  const view = viewOf(started("r"), interrupted({ id: "i1", message: "Sure?" }))
  expect(view.snapshot().steps[0]).toMatchObject({
    kind: "approval",
    state: "waiting",
  })

  expect(view.respond("i1", false, "too risky")).toEqual({
    interruptId: "i1",
    status: "resolved",
    payload: { approved: false, reason: "too risky" },
  })
  const snap = view.snapshot()
  expect(snap.steps[0]).toMatchObject({
    state: "stopped",
    request: { id: "i1", answer: "denied", note: "too risky" },
  })
  expect(snap.interrupts).toEqual([])
  expect(snap.run?.state).toBe("queued")
  expect(view.respond("i1", false)).toBeUndefined()
  expect(view.respond("i1", true)).toBeUndefined()

  view.apply(started("r2"))
  view.apply(finished({ type: "success" }))
  expect(view.snapshot().steps[0]?.state).toBe("stopped")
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

test("toSteps folds a finished stream", () => {
  expect(toSteps(run).map((s) => s.id)).toEqual(["reasoning:m1", "c1"])
})

test("ignored and unknown events change nothing", () => {
  const view = viewOf(started("r"))
  const before = view.snapshot()
  view.apply({ type: "STEP_STARTED", stepName: "plan" })
  view.apply({ type: "STATE_DELTA", delta: [] })
  view.apply({ type: "NEW_IN_1_1" } as any)
  expect(view.snapshot()).toEqual(before)
})

test("an approved approval is done after success, a tool without a result is stopped", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    toolCall("c2"),
    interrupted({ id: "i1" }, { id: "i2", toolCallId: "c1" }),
  )
  view.respond("i1", true)
  expect(view.snapshot().run?.state).toBe("waiting")
  view.respond("i2", true)
  expect(view.snapshot().run?.state).toBe("queued")
  view.apply(started("r2"))
  view.apply(finished({ type: "success", pendingToolCallIds: ["c2"] }))
  expect(states(view)).toEqual({
    "interrupt:i1": "done",
    c1: "stopped",
    c2: "running",
  })
})

test.each([
  [true, "queued"],
  [false, "stopped"],
])("a suspended subagent can be answered: %s", (approved, state) => {
  const view = viewOf(
    started("r"),
    { type: "SUBAGENT_STARTED", subagentRunId: "s1", name: "Research" },
    suspended("i1"),
    interrupted({ id: "i1", message: "Search the web?" }),
  )
  let snap = view.snapshot()
  // One step asks, not a second approval step for the same id.
  expect(snap.steps).toHaveLength(1)
  expect(snap.steps[0]).toMatchObject({
    state: "waiting",
    request: { id: "i1", reason: "Search the web?" },
  })

  expect(view.respond("i1", approved)).toEqual(toResume("i1", approved))
  expect(view.respond("i1", approved)).toBeUndefined()
  snap = view.snapshot()
  expect(snap.steps[0]?.state).toBe(state)
  expect(snap.interrupts).toEqual([])
  expect(snap.run?.state).toBe("queued")
})

test("one answer frees both the subagent and the tool call it points at", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    suspended("i1"),
    interrupted({ id: "i1", toolCallId: "c1" }),
  )
  expect(states(view)).toEqual({ c1: "waiting", "subagent:s1": "waiting" })
  expect(view.respond("i1", true)).toBeDefined()
  expect(states(view)).toEqual({ c1: "queued", "subagent:s1": "queued" })
  expect(view.snapshot().run?.state).toBe("queued")
})

test("a subagent with several interrupts waits for every answer", () => {
  const view = viewOf(
    started("r"),
    suspended("i1", "i2"),
    interrupted({ id: "i1" }, { id: "i2" }),
  )
  view.respond("i1", true)
  expect(view.snapshot()).toMatchObject({
    run: { state: "waiting" },
    steps: [{ state: "waiting", request: { id: "i2" } }],
  })
  expect(view.snapshot().steps[0]?.request?.answer).toBeUndefined()
  view.respond("i2", true)
  expect(view.snapshot()).toMatchObject({
    run: { state: "queued" },
    steps: [{ state: "queued", request: { id: "i2", answer: "approved" } }],
  })
})

test("one denial stops a subagent, after every interrupt is answered", () => {
  const view = viewOf(
    started("r"),
    suspended("i1", "i2"),
    interrupted({ id: "i1" }, { id: "i2" }),
  )
  view.respond("i1", false)
  expect(states(view)).toEqual({ "subagent:s1": "waiting" })
  expect(view.respond("i2", true)).toEqual(toResume("i2", true))
  expect(view.snapshot().steps[0]).toMatchObject({
    state: "stopped",
    request: { id: "i1", answer: "denied" },
  })
})

test("an answer given before the run reports the interrupt is kept", () => {
  const view = viewOf(started("r"), suspended("i1"))
  expect(view.respond("i1", true)).toEqual(toResume("i1", true))
  expect(view.snapshot().run?.state).toBe("running")
  view.apply(interrupted({ id: "i1" }))
  expect(view.snapshot()).toMatchObject({
    run: { state: "queued" },
    steps: [{ id: "subagent:s1", state: "queued" }],
    interrupts: [],
  })
})

test("a subagent suspended without ids does not hold the run", () => {
  const view = viewOf(started("r"), suspended(), interrupted({ id: "i1" }))
  view.respond("i1", true)
  expect(view.snapshot().run?.state).toBe("queued")
  expect(states(view)).toEqual({
    "subagent:s1": "queued",
    "interrupt:i1": "queued",
  })
})

test("a new run replaces interrupts answered elsewhere", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    interrupted({ id: "i1", toolCallId: "c1" }),
    started("r2"),
  )
  expect(view.respond("i1", true)).toBeUndefined()
  expect(states(view)).toEqual({ c1: "running" })
  view.apply(interrupted({ id: "i2", toolCallId: "c1" }))
  expect(view.snapshot().steps[0]?.request?.id).toBe("i2")
  expect(view.respond("i2", true)).toBeDefined()
})

test.each<[string, AgUiEvent, string]>([
  ["failed", { type: "RUN_ERROR", message: "boom" }, "failed"],
  ["cancelled", finished({ type: "cancelled" }), "stopped"],
  ["successful", finished({ type: "success" }), "done"],
])(
  "a %s run settles its interrupts and cannot be answered",
  (_, end, state) => {
    const view = viewOf(
      started("r"),
      toolCall("c1"),
      suspended("i2"),
      interrupted({ id: "i1", toolCallId: "c1" }, { id: "i2" }, { id: "i3" }),
      end,
    )
    for (const id of ["i1", "i2", "i3"])
      expect(view.respond(id, true)).toBeUndefined()
    const snap = view.snapshot()
    expect(snap.run?.state).toBe(state)
    expect(snap.interrupts).toEqual([])
    expect(snap.steps.map((s) => s.state)).toEqual([
      "stopped",
      "stopped",
      "stopped",
    ])
  },
)

test("a request that arrives after the run ended cannot revive it", () => {
  const view = viewOf(
    started("r"),
    { type: "RUN_ERROR", message: "boom" },
    suspended("i1"),
  )
  expect(view.respond("i1", true)).toBeUndefined()
  expect(view.snapshot().run?.state).toBe("failed")
})

test("a late interrupt finish cannot revive an ended run", () => {
  const view = viewOf(
    started("r"),
    { type: "RUN_ERROR", message: "boom" },
    interrupted({ id: "i1" }),
  )
  expect(view.respond("i1", true)).toBeUndefined()
  expect(view.snapshot()).toMatchObject({
    run: { state: "failed" },
    steps: [],
    interrupts: [],
  })
})

test("a subagent suspended after the run ended is stopped, not waiting", () => {
  const view = viewOf(
    started("r"),
    { type: "RUN_ERROR", message: "boom" },
    suspended("i1"),
  )
  expect(states(view)).toEqual({ "subagent:s1": "stopped" })
  expect(view.respond("i1", true)).toBeUndefined()
})

test("a pending tool call is running after success, not waiting", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    interrupted({ id: "i1", toolCallId: "c1" }),
    finished({ type: "success", pendingToolCallIds: ["c1"] }),
  )
  expect(states(view)).toEqual({ c1: "running" })
  expect(view.snapshot().interrupts).toEqual([])
  expect(view.respond("i1", true)).toBeUndefined()
})

test("a tool result that arrives first releases the waiting run", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    interrupted({ id: "i1", toolCallId: "c1" }),
    {
      type: "TOOL_CALL_RESULT",
      messageId: "m1",
      toolCallId: "c1",
      content: "ok",
    },
  )
  expect(view.snapshot()).toMatchObject({
    run: { state: "queued" },
    steps: [{ id: "c1", state: "done" }],
    interrupts: [],
  })
  expect(view.respond("i1", true)).toBeUndefined()
})

test("an interrupt outcome with no interrupts does not hold the run", () => {
  const view = viewOf(started("r"), interrupted())
  expect(view.snapshot().run?.state).toBe("queued")
})

test("event types that collide with Object.prototype are ignored", () => {
  const view = createView()
  for (const type of ["__proto__", "constructor", "toString"])
    view.apply({ type } as unknown as AgUiEvent)
  expect(view.snapshot().steps).toEqual([])
})

const T = { threadId: "t" }
const end = (timestamp?: number): AgUiEvent => ({
  type: "RUN_FINISHED",
  runId: "r",
  timestamp,
  ...T,
})
const result = (toolCallId: string, timestamp?: number): AgUiEvent => ({
  type: "TOOL_CALL_RESULT",
  messageId: `result:${toolCallId}`,
  toolCallId,
  content: "ok",
  timestamp,
})

test("a denied call stays stopped when its result arrives", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    interrupted({ id: "i1", toolCallId: "c1" }),
  )
  view.respond("i1", false)
  view.apply(started("r2"))
  view.apply(result("c1"))
  expect(view.snapshot().steps[0]).toMatchObject({
    state: "stopped",
    output: "ok",
    request: { answer: "denied" },
  })
})

test("subagent work is nested and its text is not in the messages", () => {
  const view = viewOf(
    started("r"),
    { type: "SUBAGENT_STARTED", subagentRunId: "a", name: "A" },
    {
      type: "SUBAGENT_STARTED",
      subagentRunId: "b",
      parentSubagentRunId: "a",
      name: "B",
    },
    { type: "TEXT_MESSAGE_START", messageId: "m1", subagentRunId: "a" },
    { type: "TEXT_MESSAGE_CONTENT", messageId: "m1", delta: "inner" },
    {
      type: "TOOL_CALL_START",
      toolCallId: "a",
      toolCallName: "read",
      subagentRunId: "b",
    },
  )
  const snap = view.snapshot()
  expect(snap.messages).toEqual([])
  expect(snap.steps).toMatchObject([
    {
      id: "subagent:a",
      steps: [{ id: "subagent:b", steps: [{ id: "a", kind: "tool" }] }],
    },
  ])
})

test("chunks without an id continue the open call of their agent", () => {
  const view = viewOf(
    started("r"),
    {
      type: "TOOL_CALL_CHUNK",
      toolCallId: "c1",
      toolCallName: "read",
      delta: '{"path":',
    },
    {
      type: "TOOL_CALL_CHUNK",
      toolCallId: "c2",
      toolCallName: "ls",
      delta: "{",
      subagentRunId: "s1",
    },
    { type: "TOOL_CALL_CHUNK", delta: '"a.ts"}' },
    { type: "TOOL_CALL_CHUNK", delta: "}", subagentRunId: "s1" },
    { type: "TOOL_CALL_CHUNK", toolCallId: "c1" },
  )
  expect(view.snapshot().steps).toMatchObject([
    { id: "c1", title: "read", input: { path: "a.ts" } },
    { id: "subagent:s1", steps: [{ id: "c2", input: {} }] },
  ])
})

test.each<[string, AgUiEvent[], string]>([
  ["finish", [end()], "done"],
  ["error", [{ type: "RUN_ERROR", message: "boom" }], "stopped"],
])("a run %s closes messages and reasoning", (_, last, state) => {
  const view = viewOf(
    started("r"),
    { type: "REASONING_MESSAGE_START", messageId: "r1" },
    { type: "TEXT_MESSAGE_START", messageId: "m1" },
    { type: "TEXT_MESSAGE_CHUNK", messageId: "m2", delta: "hi" },
    ...last,
  )
  const snap = view.snapshot()
  expect(snap.messages.map((m) => m.state)).toEqual([state, state])
  expect(snap.steps[0]).toMatchObject({ title: "Thought", state })
})

test("a chunked item closes when another starts", () => {
  const view = viewOf(
    started("r"),
    { type: "TEXT_MESSAGE_CHUNK", messageId: "m1", delta: "hi" },
    toolCall("c1"),
  )
  expect(view.snapshot().messages[0]?.state).toBe("done")
})

test("the title follows the input and state", () => {
  const view = createView({
    title: (_, input, state) => `${state} ${JSON.stringify(input)}`,
  })
  view.apply(toolCall("c1"))
  view.apply({ type: "TOOL_CALL_ARGS", toolCallId: "c1", delta: "1" })
  view.apply(result("c1"))
  expect(view.snapshot().steps[0]?.title).toBe("done 1")
})

test("a call ends with its result, not with its arguments", () => {
  const view = viewOf(
    started("r"),
    { ...toolCall("c1"), timestamp: 1000 } as AgUiEvent,
    { type: "TOOL_CALL_END", toolCallId: "c1", timestamp: 1200 },
  )
  expect(view.snapshot().steps[0]?.endedAt).toBeUndefined()
  view.apply(result("c1", 61000))
  expect(view.snapshot().steps[0]?.endedAt).toBe(61000)
})

test("a reopened call does not double its arguments", () => {
  const args: AgUiEvent = {
    type: "TOOL_CALL_ARGS",
    toolCallId: "c1",
    delta: '{"cmd":"ls"}',
  }
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    args,
    { type: "TOOL_CALL_END", toolCallId: "c1" },
    interrupted({ id: "i1", toolCallId: "c1" }),
  )
  view.respond("i1", true)
  for (const e of [started("r2"), toolCall("c1"), args]) view.apply(e)
  expect(view.snapshot().steps[0]?.input).toEqual({ cmd: "ls" })
})

test("without pendingToolCallIds, calls with no result stay running", () => {
  const view = viewOf(
    started("r"),
    toolCall("c1"),
    { type: "TOOL_CALL_END", toolCallId: "c1" },
    end(),
  )
  expect(states(view)).toEqual({ c1: "running" })
})

test("one reasoning span is one step", () => {
  const message = (messageId: string): AgUiEvent[] => [
    { type: "REASONING_MESSAGE_START", messageId },
    { type: "REASONING_MESSAGE_CONTENT", messageId, delta: messageId },
    { type: "REASONING_MESSAGE_END", messageId },
  ]
  const view = viewOf(
    started("r"),
    { type: "REASONING_START", messageId: "span" },
    ...message("a"),
    ...message("b"),
  )
  expect(view.snapshot().steps).toMatchObject([
    { state: "running", title: "Thinking", output: "a\n\nb" },
  ])
  view.apply({ type: "REASONING_END", messageId: "span" })
  expect(view.snapshot().steps).toMatchObject([
    { state: "done", title: "Thought" },
  ])
})

test("a messages snapshot replaces by id and appends the rest", () => {
  const view = viewOf(
    { type: "TEXT_MESSAGE_CHUNK", messageId: "m1", delta: "old" },
    {
      type: "MESSAGES_SNAPSHOT",
      messages: [
        { id: "u1", role: "user", content: [{ type: "text", text: "hi" }] },
        { id: "m1", role: "assistant", content: "new" },
        { id: "m2", role: "assistant", toolCalls: [] },
        { id: "t1", role: "tool", content: "x", toolCallId: "c1" },
      ],
    },
  )
  expect(view.snapshot().messages.map((m) => [m.id, m.text])).toEqual([
    ["m1", "new"],
    ["u1", "hi"],
  ])
})

test("a failed subagent leaves nothing running or waiting under it", () => {
  const view = viewOf(
    started("r"),
    { type: "SUBAGENT_STARTED", subagentRunId: "a" },
    { ...toolCall("c1"), subagentRunId: "a" } as AgUiEvent,
    { type: "SUBAGENT_ERROR", subagentRunId: "a", message: "boom" },
    end(),
  )
  expect(view.snapshot().steps[0]?.steps?.[0]?.state).toBe("stopped")
})

test("a call left in a finished subagent is stopped by a successful run", () => {
  const view = viewOf(
    started("r"),
    { ...toolCall("c1"), subagentRunId: "a" } as AgUiEvent,
    { type: "SUBAGENT_FINISHED", subagentRunId: "a" },
    end(),
  )
  expect(view.snapshot().steps[0]?.steps?.[0]?.state).toBe("stopped")
})

test("a resumed subagent has no end time until it finishes", () => {
  const view = viewOf(
    started("r"),
    { type: "SUBAGENT_STARTED", subagentRunId: "s1", timestamp: 1 },
    { ...suspended("i1"), timestamp: 2 } as AgUiEvent,
  )
  expect(view.snapshot().steps[0]?.endedAt).toBeUndefined()
  view.apply(started("r2"))
  view.apply({ type: "SUBAGENT_STARTED", subagentRunId: "s1", timestamp: 3 })
  expect(view.snapshot().steps[0]).toMatchObject({
    state: "running",
    startedAt: 1,
  })
  expect(view.snapshot().steps[0]?.endedAt).toBeUndefined()
})

test("a chunked message closes when another kind reuses its id", () => {
  const view = viewOf(
    { type: "TEXT_MESSAGE_CHUNK", messageId: "m1", delta: "hi" },
    { type: "REASONING_MESSAGE_CHUNK", messageId: "m1", delta: "plan" },
  )
  expect(view.snapshot().messages[0]?.state).toBe("done")
})

test("a chunk without an id continues an explicitly started item", () => {
  const view = viewOf(
    { type: "TEXT_MESSAGE_START", messageId: "m1" },
    { type: "TEXT_MESSAGE_CHUNK", delta: "hi" },
    toolCall("c1"),
    { type: "TOOL_CALL_CHUNK", delta: "1" },
  )
  expect(view.snapshot().messages).toMatchObject([
    { text: "hi", state: "running" },
  ])
  expect(view.snapshot().steps[0]?.input).toBe(1)
})

test("reasoning left open by chunks is done when the run finishes", () => {
  const view = viewOf(
    started("r"),
    { type: "REASONING_MESSAGE_CHUNK", messageId: "r1", delta: "plan" },
    end(),
  )
  expect(view.snapshot().steps[0]).toMatchObject({
    state: "done",
    title: "Thought",
  })
})
