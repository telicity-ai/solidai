import type { Run, Step, StepKind, StepState } from "@solidh/core"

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

/** One entry of `RunAgentInput.resume`. Payload shape is this adapter's convention. */
export interface ResumeEntry {
  interruptId: string
  status: "resolved"
  payload: { approved: boolean; reason?: string }
}
