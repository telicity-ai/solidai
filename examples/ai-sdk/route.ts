import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  type LanguageModel,
  streamText,
  tool,
  type UIMessage,
} from "ai"
import { z } from "zod"

export function route(model: LanguageModel) {
  // The browser sends the whole conversation, so an approval in it proves nothing.
  // The SDK signs each request with this secret and rejects answers it did not issue.
  // With more than one server, share the secret and keep `used` in a database.
  const secret = crypto.randomUUID() + crypto.randomUUID()
  const used = new Set<string>()
  return async (request: Request) => {
    const { messages }: { messages: UIMessage[] } = await request.json()
    const result = streamText({
      model,
      system:
        "For time questions call clock once. If the person denies it, say that nothing ran and do not ask again.",
      messages: await convertToModelMessages(messages, {
        ignoreIncompleteToolCalls: true,
      }),
      tools: {
        clock: tool({
          description: "Read server time",
          inputSchema: z.object({}),
          execute: (_input, { toolCallId }) => {
            if (used.has(toolCallId)) throw Error("Already ran")
            used.add(toolCallId)
            console.info("Reading clock")
            return new Date().toISOString()
          },
        }),
      },
      toolApproval: { clock: "user-approval" },
      experimental_toolApprovalSecret: secret,
      abortSignal: request.signal,
    })
    return createUIMessageStreamResponse({ stream: result.toUIMessageStream() })
  }
}
