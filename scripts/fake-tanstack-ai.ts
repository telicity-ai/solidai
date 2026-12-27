import type { AnyTextAdapter } from "@tanstack/ai"
export const model = () =>
  ({
    kind: "text",
    name: "fake",
    model: "fake",
    "~types": {},
    async *chatStream(o: {
      messages: { role: string }[]
      runId: string
      threadId: string
    }) {
      const last = o.messages.at(-1)
      const text = JSON.stringify(last)
      const base = {
        threadId: o.threadId,
        runId: o.runId,
        timestamp: Date.now(),
        model: "fake",
      }
      yield { ...base, type: "RUN_STARTED" }
      if (text.includes("break")) {
        yield { ...base, type: "RUN_ERROR", message: "Example failure" }
        return
      }
      if (last?.role === "user" && text.includes("time?")) {
        const call = {
          ...base,
          toolCallId: crypto.randomUUID(),
          toolName: "clock",
        }
        yield {
          ...call,
          type: "TOOL_CALL_START",
          toolCallName: "clock",
          index: 0,
        }
        yield { ...call, type: "TOOL_CALL_ARGS", delta: "{}" }
        yield { ...call, type: "TOOL_CALL_END" }
        yield { ...base, type: "RUN_FINISHED", finishReason: "tool_calls" }
        return
      }
      const message = { ...base, messageId: crypto.randomUUID() }
      const delta =
        last?.role === "tool"
          ? /denied|declined|rejected/i.test(text)
            ? "Skipped"
            : "Finished"
          : text.includes("slow")
            ? "Working"
            : text.includes("later")
              ? "Later reply"
              : text.includes("count")
                ? `Turns: ${o.messages.filter((m) => m.role === "user").length}`
                : "Hello there"
      yield { ...message, type: "TEXT_MESSAGE_START", role: "assistant" }
      yield { ...message, type: "TEXT_MESSAGE_CONTENT", delta }
      if (delta === "Working")
        await new Promise((resolve) => setTimeout(resolve, 10000))
      yield { ...message, type: "TEXT_MESSAGE_END" }
      yield { ...base, type: "RUN_FINISHED", finishReason: "stop" }
    },
  }) as unknown as AnyTextAdapter
