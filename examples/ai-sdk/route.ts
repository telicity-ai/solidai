import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  isToolUIPart,
  type LanguageModel,
  streamText,
  tool,
  type UIMessage,
} from "ai"
import { z } from "zod"

export function route(model: LanguageModel) {
  // One local user, one pending clock read, no arguments.
  let pending: { owner: string; id: string; call: string } | undefined
  return async (request: Request) => {
    const { messages }: { messages: UIMessage[] } = await request.json()
    const last = messages.at(-1)
    const answer = last?.parts.find(isToolUIPart)
    const owner = crypto.randomUUID()
    const headers = {
      "Set-Cookie":
        "clock=" + owner + "; HttpOnly; SameSite=Strict; Path=/api/chat",
    }
    if (last?.role === "assistant") {
      if (
        !pending ||
        !request.headers
          .get("cookie")
          ?.split("; ")
          .includes("clock=" + pending.owner) ||
        answer?.state !== "approval-responded" ||
        answer.type !== "tool-clock" ||
        answer.approval.id !== pending.id ||
        answer.toolCallId !== pending.call ||
        typeof answer.approval.approved !== "boolean"
      )
        return new Response(null, { status: 403 })
      const toolCallId = pending.call
      pending = undefined
      const approved = answer.approval.approved
      const stream = createUIMessageStream({
        execute({ writer }) {
          let prompt = "The clock request was denied. Confirm that nothing ran."
          if (approved) {
            console.info("Reading clock")
            const output = new Date().toISOString()
            writer.write({ type: "tool-output-available", toolCallId, output })
            prompt = "Report the clock result: " + output
          } else writer.write({ type: "tool-output-denied", toolCallId })
          writer.merge(
            streamText({
              model,
              prompt,
              onError: () => {},
              abortSignal: request.signal,
            }).toUIMessageStream({ sendStart: false }),
          )
        },
      })
      return createUIMessageStreamResponse({ stream })
    }
    const prompt = last?.parts.find((p) => p.type === "text")?.text
    if (last?.role !== "user" || typeof prompt !== "string")
      return new Response(null, { status: 400 })
    const result = streamText({
      model,
      prompt,
      onError: () => {},
      abortSignal: request.signal,
      providerOptions: { openai: { parallelToolCalls: false } },
      system: "For time questions call clock exactly once.",
      tools: {
        clock: tool({
          description: "Read server time",
          inputSchema: z.object({}),
          needsApproval: true,
        }),
      },
    })
    const stream = result.toUIMessageStream().pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          if (chunk.type === "tool-approval-request")
            pending = { owner, id: chunk.approvalId, call: chunk.toolCallId }
          controller.enqueue(chunk)
        },
      }),
    )
    return createUIMessageStreamResponse({ stream, headers })
  }
}
