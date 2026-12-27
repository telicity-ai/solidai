import {
  type AnyTextAdapter,
  chat,
  chatParamsFromRequest,
  toolDefinition,
  toServerSentEventsResponse,
} from "@tanstack/ai"

export function route(adapter: AnyTextAdapter) {
  // One local user, one pending clock read, no arguments.
  let pending:
    | { owner: string; thread: string; run: string; id: string; call: string }
    | undefined
  return async (request: Request) => {
    const { threadId, runId, parentRunId, resume, messages } =
      await chatParamsFromRequest(request)
    const owner = crypto.randomUUID()
    const decision = resume?.[0]
    let allowed: string | undefined
    if (decision) {
      if (
        !pending ||
        !request.headers
          .get("cookie")
          ?.split("; ")
          .includes("clock=" + pending.owner) ||
        pending.thread !== threadId ||
        pending.run !== parentRunId ||
        pending.id !== decision.interruptId ||
        resume?.length !== 1 ||
        decision.status !== "resolved" ||
        !decision.payload ||
        typeof decision.payload !== "object" ||
        !("approved" in decision.payload) ||
        typeof decision.payload.approved !== "boolean"
      )
        return new Response(null, { status: 403 })
      if (decision.payload.approved) allowed = pending.call
      pending = undefined
    }
    const clock = toolDefinition({
      name: "clock",
      description: "Read server time",
      needsApproval: true,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    }).server(async (_, context) => {
      if (!allowed || context?.toolCallId !== allowed)
        throw Error("Approval required")
      allowed = undefined
      console.info("Reading clock")
      return new Date().toISOString()
    })
    const abortController = new AbortController()
    request.signal.addEventListener("abort", () => abortController.abort(), {
      once: true,
    })
    const events = chat({
      adapter,
      threadId,
      runId,
      parentRunId,
      resume,
      messages,
      abortController,
      modelOptions: { parallel_tool_calls: false },
      systemPrompts: [
        "For time questions call clock once. After a result or denial, summarize it without calling again.",
      ],
      tools: [clock],
    })
    async function* remember() {
      for await (const event of events) {
        if (
          event.type === "RUN_FINISHED" &&
          event.outcome?.type === "interrupt"
        ) {
          const interrupt = event.outcome.interrupts[0]
          if (interrupt?.toolCallId)
            pending = {
              owner,
              thread: threadId,
              run: runId,
              id: interrupt.id,
              call: interrupt.toolCallId,
            }
        }
        yield event
      }
    }
    const response = toServerSentEventsResponse(remember())
    response.headers.set(
      "Set-Cookie",
      "clock=" + owner + "; HttpOnly; SameSite=Strict; Path=/api/chat",
    )
    return response
  }
}
