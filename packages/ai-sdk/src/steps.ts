import type { Step, StepKind, StepRequest, StepState } from "@solidual/core"
import {
  type ChatStatus,
  getToolOrDynamicToolName,
  isToolUIPart,
  type UIMessage,
} from "ai"

export interface ToStepsOptions {
  /** `chat.status()`. Without it an interrupted call would look like it is still running. */
  status: ChatStatus
  /** Turn a tool name and its input into a sentence. */
  title?: (tool: string, input: unknown, state: StepState) => string | undefined
  /** Which tools are commands or other agents. Everything else is a "tool". */
  kind?: (tool: string) => StepKind | undefined
}

export function toSteps(message: UIMessage, options: ToStepsOptions): Step[] {
  const live = options.status === "streaming" || options.status === "submitted"
  const settle = (state: StepState): StepState =>
    state === "running" && !live ? "stopped" : state
  // The SDK continues only after every approval is answered. Until then an approved call has not started.
  const holding = message.parts.some(
    (part) =>
      isToolUIPart(part) &&
      part.state === "approval-requested" &&
      !part.approval.isAutomatic,
  )
  const steps: Step[] = []
  message.parts.forEach((part, index) => {
    if (part.type === "reasoning") {
      const state = settle(part.state === "streaming" ? "running" : "done")
      steps.push({
        id: `${message.id}:${index}`,
        kind: "reasoning",
        state,
        title: state === "running" ? "Thinking" : "Thought",
        output: part.text,
      })
    } else if (isToolUIPart(part)) {
      const approvedEarly =
        holding && part.state === "approval-responded" && part.approval.approved
      const state = approvedEarly ? "queued" : settle(toolState(part))
      const name = getToolOrDynamicToolName(part)
      steps.push({
        id: part.toolCallId,
        kind: options.kind?.(name) ?? "tool",
        state,
        title: options.title?.(name, part.input, state) ?? part.title ?? name,
        input: part.input,
        output: part.output,
        error: part.errorText,
        request: toRequest(part),
      })
    }
  })
  return steps
}

type ToolPart = Extract<UIMessage["parts"][number], { toolCallId: string }>

function toolState(part: ToolPart): StepState {
  switch (part.state) {
    case "input-streaming":
    case "input-available":
      return "running"
    case "approval-requested":
      return part.approval.isAutomatic ? "running" : "waiting"
    case "approval-responded":
      return part.approval.approved ? "running" : "stopped"
    case "output-available":
      return part.preliminary ? "running" : "done"
    case "output-error":
      return "failed"
    case "output-denied":
      return "stopped"
  }
}

function toRequest(part: ToolPart): StepRequest | undefined {
  const a = part.approval
  if (!a) return undefined
  return {
    id: a.id,
    automatic: a.isAutomatic,
    reason: a.requestReason,
    note: a.reason,
    answer:
      a.approved === undefined ? undefined : a.approved ? "approved" : "denied",
  }
}

export function toSources(
  message: UIMessage,
): import("@solidual/core").Source[] {
  const sources: import("@solidual/core").Source[] = []
  for (const part of message.parts) {
    if (part.type === "source-url")
      sources.push({
        id: part.sourceId,
        title: part.title ?? part.url,
        url: part.url,
        kind: "web",
      })
    if (part.type === "source-document")
      sources.push({ id: part.sourceId, title: part.title, kind: "file" })
  }
  return sources
}
