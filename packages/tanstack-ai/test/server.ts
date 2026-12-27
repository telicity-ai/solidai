import { type AnyTextAdapter, chat } from "@tanstack/ai"
import type { RunAgentInputContext } from "@tanstack/ai-client"

export function reply(
  adapter: AnyTextAdapter,
  messages: Parameters<typeof chat>[0]["messages"],
  tools: Parameters<typeof chat>[0]["tools"],
  request: RunAgentInputContext,
) {
  return chat({
    adapter,
    messages,
    tools,
    threadId: request.threadId,
    runId: request.runId,
    parentRunId: request.parentRunId,
    resume: request.resume,
  })
}
