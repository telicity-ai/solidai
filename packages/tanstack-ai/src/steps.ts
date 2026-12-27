import type { Step, StepKind, StepState } from "@solidual/core"
import type {
  ToolCallPart,
  ToolResultPart,
  UIMessage,
} from "@tanstack/ai-client"

export interface ToStepsOptions {
  /** `chat.status()`. Without it an interrupted call would look like it is still running. */
  status: import("@tanstack/ai-client").ChatClientState
  title?: (tool: string, input: unknown, state: StepState) => string | undefined
  /** Which tools are commands or other agents. Everything else is a "tool". */
  kind?: (tool: string) => StepKind | undefined
}

export function toSteps(message: UIMessage, options: ToStepsOptions): Step[] {
  const live = options.status === "streaming" || options.status === "submitted"
  const settle = (state: StepState): StepState =>
    state === "running" && !live ? "stopped" : state
  const results = new Map<string, ToolResultPart>()
  for (const part of message.parts)
    if (part.type === "tool-result") results.set(part.toolCallId, part)

  // The client continues only after every approval is answered. Until then an approved call has not started.
  const holding = message.parts.some(
    (part) => part.type === "tool-call" && isOpen(part as ToolCallPart),
  )
  const steps: Step[] = []
  message.parts.forEach((part, index) => {
    if (part.type === "thinking") {
      // A thinking part has no state of its own: it is running while it is the last part of a live message.
      const running = live && index === message.parts.length - 1
      steps.push({
        id: `${message.id}:${index}`,
        kind: "reasoning",
        state: running ? "running" : "done",
        title: running ? "Thinking" : "Thought",
        output: part.content,
      })
    } else if (part.type === "tool-call") {
      const call = part as ToolCallPart
      const result = results.get(call.id)
      const approvedEarly =
        call.state !== "error" &&
        holding &&
        !result &&
        call.approval?.approved === true &&
        call.state !== "complete"
      const state = approvedEarly ? "queued" : settle(toolState(call, result))
      const input = call.input ?? parse(call.arguments)
      steps.push({
        id: call.id,
        kind: options.kind?.(call.name) ?? "tool",
        state,
        title: options.title?.(call.name, input, state) ?? call.name,
        input,
        output: call.output ?? result?.content,
        error: result?.error,
        request: call.approval && {
          id: call.approval.id,
          answer:
            call.approval.approved === undefined
              ? undefined
              : call.approval.approved
                ? "approved"
                : "denied",
        },
      })
    } else if (part.type === "subagent") {
      const agent = part.subagent
      const state: StepState = (
        {
          running: "running",
          suspended: "waiting",
          finished: "done",
          error: "failed",
        } as const
      )[agent.status]
      steps.push({
        id: agent.id,
        kind: "subagent",
        state: settle(state),
        title: agent.name ?? "Subagent",
        error: agent.error?.message,
        steps: agent.messages.flatMap((child) =>
          toSteps(child as UIMessage, {
            ...options,
            status: agent.status === "running" ? options.status : "ready",
          }),
        ),
      })
    }
  })
  return steps
}

const isOpen = (call: ToolCallPart) =>
  call.state === "approval-requested" && call.approval?.approved === undefined

function toolState(
  call: ToolCallPart,
  result: ToolResultPart | undefined,
): StepState {
  if (result?.outcome === "denied" || result?.outcome === "cancelled")
    return "stopped"
  if (result?.state === "error" || call.state === "error") return "failed"
  if (call.approval?.approved === false) return "stopped"
  if (isOpen(call)) return "waiting"
  if (result?.state === "complete" || call.state === "complete") return "done"
  switch (call.state) {
    case "approval-requested":
    case "approval-responded":
    case "input-streaming":
    case "input-complete":
    case "awaiting-input":
      return "running"
  }
}

// Arguments stream in as partial JSON, so a failed parse is normal here.
function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
