import type { Run, Step, StepKind, StepState, TokenUsage } from "@solidh/core"

/** AG-UI 1.0 events, structural subset of the frozen schema. */
export type AgUiEvent =
  | { type: "RUN_STARTED"; threadId: string; runId: string; timestamp?: number }
  | {
      type: "RUN_FINISHED"
      threadId: string
      runId: string
      outcome?:
        | { type: "success"; pendingToolCallIds?: string[] }
        | { type: "interrupt"; interrupts: Interrupt[] }
        | { type: "cancelled" }
      usage?: AgUiUsage[]
      timestamp?: number
    }
  | {
      type: "RUN_ERROR"
      message: string
      code?: string
      usage?: AgUiUsage[]
      timestamp?: number
    }
  | { type: "STEP_STARTED"; stepName: string; timestamp?: number }
  | { type: "STEP_FINISHED"; stepName: string; timestamp?: number }
  | { type: "TEXT_MESSAGE_START"; messageId: string; role?: string }
  | { type: "TEXT_MESSAGE_CONTENT"; messageId: string; delta: string }
  | { type: "TEXT_MESSAGE_END"; messageId: string }
  | {
      type: "TEXT_MESSAGE_CHUNK"
      messageId?: string
      role?: string
      delta?: string
    }
  | {
      type: "TOOL_CALL_START"
      toolCallId: string
      toolCallName: string
      parentMessageId?: string
      timestamp?: number
    }
  | { type: "TOOL_CALL_ARGS"; toolCallId: string; delta: string }
  | { type: "TOOL_CALL_END"; toolCallId: string; timestamp?: number }
  | {
      type: "TOOL_CALL_CHUNK"
      toolCallId?: string
      toolCallName?: string
      delta?: string
      timestamp?: number
    }
  | {
      type: "TOOL_CALL_RESULT"
      messageId: string
      toolCallId: string
      content: string
    }
  | { type: "STATE_SNAPSHOT"; snapshot: unknown }
  | { type: "STATE_DELTA"; delta: unknown[] }
  | { type: "MESSAGES_SNAPSHOT"; messages: unknown[] }
  | {
      type: "ACTIVITY_SNAPSHOT"
      messageId: string
      activityType: string
      content: unknown
    }
  | {
      type: "ACTIVITY_DELTA"
      messageId: string
      activityType: string
      patch: unknown[]
    }
  | { type: "REASONING_START"; messageId: string; timestamp?: number }
  | {
      type: "REASONING_MESSAGE_START"
      messageId: string
      role?: string
      timestamp?: number
    }
  | { type: "REASONING_MESSAGE_CONTENT"; messageId: string; delta: string }
  | { type: "REASONING_MESSAGE_END"; messageId: string; timestamp?: number }
  | {
      type: "REASONING_MESSAGE_CHUNK"
      messageId?: string
      delta?: string
      timestamp?: number
    }
  | { type: "REASONING_END"; messageId: string; timestamp?: number }
  | {
      type: "REASONING_ENCRYPTED_VALUE"
      subtype: string
      entityId: string
      encryptedValue: string
    }
  | {
      type: "SUBAGENT_STARTED"
      subagentRunId: string
      name?: string
      parentToolCallId?: string
      timestamp?: number
    }
  | {
      type: "SUBAGENT_FINISHED"
      subagentRunId: string
      outcome?:
        | { type: "success" }
        | { type: "suspended"; interruptIds?: string[] }
      timestamp?: number
    }
  | {
      type: "SUBAGENT_ERROR"
      subagentRunId: string
      message: string
      timestamp?: number
    }
  | { type: "RAW"; event: unknown; source?: string }
  | { type: "CUSTOM"; name: string; value: unknown }

export interface Interrupt {
  id: string
  reason?: string
  message?: string
  toolCallId?: string
}

export interface AgUiUsage {
  inputTokens?: number
  outputTokens?: number
  cachedInputTokens?: number
  reasoningTokens?: number
}

export interface Message {
  id: string
  role: string
  text: string
  state: StepState
}

export interface View {
  run?: Run
  steps: Step[]
  messages: Message[]
  state?: unknown
  interrupts: Interrupt[]
}

export interface ViewOptions {
  title?: (tool: string, input: unknown, state: StepState) => string | undefined
  kind?: (tool: string) => StepKind | undefined
  onCustom?: (name: string, value: unknown) => void
}

export function createView(options: ViewOptions = {}) {
  const steps: Step[] = []
  const byId = new Map<string, Step>()
  const messages: Message[] = []
  const args = new Map<string, string>()
  let run: Run | undefined
  let state: unknown
  let interrupts: Interrupt[] = []
  let lastTextId: string | undefined
  let lastReasoningId: string | undefined

  const step = (id: string, kind: StepKind, title: string): Step => {
    let found = byId.get(id)
    if (!found) {
      found = { id, kind, state: "running", title }
      byId.set(id, found)
      steps.push(found)
    }
    return found
  }
  const message = (id: string, role = "assistant"): Message => {
    let found = messages.find((m) => m.id === id)
    if (!found) {
      found = { id, role, text: "", state: "running" }
      messages.push(found)
    }
    return found
  }
  const settleOpen = (to: StepState) => {
    for (const s of steps)
      if (s.state === "running" || s.state === "queued") s.state = to
  }
  const addUsage = (usage?: AgUiUsage[]) => {
    if (!run || !usage?.length) return
    const total: TokenUsage = run.usage ?? { input: 0, output: 0 }
    for (const u of usage) {
      total.input += u.inputTokens ?? 0
      total.output += u.outputTokens ?? 0
      if (u.cachedInputTokens)
        total.cached = (total.cached ?? 0) + u.cachedInputTokens
      if (u.reasoningTokens)
        total.reasoning = (total.reasoning ?? 0) + u.reasoningTokens
    }
    run.usage = total
  }

  function apply(event: AgUiEvent): void {
    switch (event.type) {
      case "RUN_STARTED":
        run = {
          id: event.runId,
          title: event.runId,
          state: "running",
          startedAt: event.timestamp,
        }
        interrupts = []
        for (const s of steps) if (s.state === "queued") s.state = "running"
        break
      case "RUN_FINISHED": {
        addUsage(event.usage)
        const outcome = event.outcome ?? { type: "success" as const }
        if (run) run.endedAt = event.timestamp
        if (outcome.type === "interrupt") {
          if (run) run.state = "waiting"
          interrupts = outcome.interrupts
          for (const interrupt of outcome.interrupts) {
            const target = interrupt.toolCallId
              ? step(interrupt.toolCallId, "tool", interrupt.toolCallId)
              : step(
                  `interrupt:${interrupt.id}`,
                  "approval",
                  interrupt.message ?? "Approval needed",
                )
            target.state = "waiting"
            target.request = {
              id: interrupt.id,
              reason: interrupt.message ?? interrupt.reason,
            }
          }
        } else if (outcome.type === "cancelled") {
          if (run) run.state = "stopped"
          settleOpen("stopped")
        } else {
          if (run) run.state = "done"
          const pending = new Set(outcome.pendingToolCallIds ?? [])
          for (const s of steps)
            if (s.state === "running" && !pending.has(s.id)) s.state = "stopped"
        }
        break
      }
      case "RUN_ERROR":
        addUsage(event.usage)
        if (run) {
          run.state = "failed"
          run.detail = event.message
          run.endedAt = event.timestamp
        }
        settleOpen("stopped")
        break
      case "TEXT_MESSAGE_START":
        lastTextId = event.messageId
        message(event.messageId, event.role)
        break
      case "TEXT_MESSAGE_CONTENT":
        message(event.messageId).text += event.delta
        break
      case "TEXT_MESSAGE_END":
        message(event.messageId).state = "done"
        break
      case "TEXT_MESSAGE_CHUNK": {
        const id = event.messageId ?? lastTextId
        if (!id) break
        lastTextId = id
        const m = message(id, event.role)
        if (event.delta) m.text += event.delta
        break
      }
      case "TOOL_CALL_START":
      case "TOOL_CALL_CHUNK": {
        if (!event.toolCallId) break
        const name = event.toolCallName ?? event.toolCallId
        const s = step(event.toolCallId, options.kind?.(name) ?? "tool", name)
        s.title = options.title?.(name, s.input, s.state) ?? name
        s.startedAt ??= event.timestamp
        if (event.type === "TOOL_CALL_CHUNK" && event.delta)
          apply({
            type: "TOOL_CALL_ARGS",
            toolCallId: event.toolCallId,
            delta: event.delta,
          })
        break
      }
      case "TOOL_CALL_ARGS": {
        const raw = (args.get(event.toolCallId) ?? "") + event.delta
        args.set(event.toolCallId, raw)
        const s = step(event.toolCallId, "tool", event.toolCallId)
        try {
          s.input = JSON.parse(raw)
        } catch {
          s.input = raw
        }
        break
      }
      case "TOOL_CALL_END": {
        const s = byId.get(event.toolCallId)
        if (s) s.endedAt = event.timestamp
        break
      }
      case "TOOL_CALL_RESULT": {
        const s = step(event.toolCallId, "tool", event.toolCallId)
        s.output = event.content
        s.state = "done"
        break
      }
      case "REASONING_START":
      case "REASONING_MESSAGE_START": {
        lastReasoningId = event.messageId
        const s = step(`reasoning:${event.messageId}`, "reasoning", "Thinking")
        s.startedAt ??= event.timestamp
        break
      }
      case "REASONING_MESSAGE_CONTENT":
      case "REASONING_MESSAGE_CHUNK": {
        const id = event.messageId ?? lastReasoningId
        if (!id || !event.delta) break
        const s = step(`reasoning:${id}`, "reasoning", "Thinking")
        s.output = `${typeof s.output === "string" ? s.output : ""}${event.delta}`
        break
      }
      case "REASONING_MESSAGE_END":
      case "REASONING_END": {
        const s = byId.get(`reasoning:${event.messageId}`)
        if (s && s.state === "running") {
          s.state = "done"
          s.title = "Thought"
          s.endedAt = event.timestamp
        }
        break
      }
      case "SUBAGENT_STARTED": {
        const s = step(
          event.subagentRunId,
          "subagent",
          event.name ?? "Subagent",
        )
        s.startedAt = event.timestamp
        break
      }
      case "SUBAGENT_FINISHED": {
        const s = step(event.subagentRunId, "subagent", "Subagent")
        s.state = event.outcome?.type === "suspended" ? "waiting" : "done"
        s.endedAt = event.timestamp
        break
      }
      case "SUBAGENT_ERROR": {
        const s = step(event.subagentRunId, "subagent", "Subagent")
        s.state = "failed"
        s.error = event.message
        s.endedAt = event.timestamp
        break
      }
      case "STATE_SNAPSHOT":
        state = event.snapshot
        break
      case "CUSTOM":
        options.onCustom?.(event.name, event.value)
        break
      default:
        break
    }
  }

  /** Answer an interrupt. Returns the resume entry for the next run, or undefined when unknown or already answered. */
  function respond(id: string, approved: boolean, reason?: string) {
    const target = steps.find(
      (s) => s.request?.id === id && s.state === "waiting",
    )
    if (!target?.request) return undefined
    target.request.answer = approved ? "approved" : "denied"
    if (reason) target.request.note = reason
    target.state = approved ? "queued" : "stopped"
    interrupts = interrupts.filter((i) => i.id !== id)
    if (run && !steps.some((s) => s.state === "waiting")) run.state = "queued"
    return toResume(id, approved, reason)
  }

  function snapshot(): View {
    return structuredClone({ run, steps, messages, state, interrupts })
  }

  return { apply, respond, snapshot }
}

export type AgUiView = ReturnType<typeof createView>

export function toSteps(
  events: readonly AgUiEvent[],
  options?: ViewOptions,
): Step[] {
  const view = createView(options)
  for (const event of events) view.apply(event)
  return view.snapshot().steps
}

/** Resume entry answering an interrupt. Payload shape is this adapter's convention. */
export function toResume(
  interruptId: string,
  approved: boolean,
  reason?: string,
) {
  return {
    interruptId,
    status: "resolved" as const,
    payload: { approved, ...(reason ? { reason } : {}) },
  }
}
