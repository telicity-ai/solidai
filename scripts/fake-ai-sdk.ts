import { MockLanguageModelV4 } from "ai/test"

export const model = () =>
  new MockLanguageModelV4({
    async doStream({ prompt, abortSignal }) {
      const last = prompt.at(-1)
      const text = JSON.stringify(last)
      const tool = last?.role === "user" && text.includes("time?")
      const slow = text.includes("slow")
      const turns = prompt.filter((m) => m.role === "user").length
      const delta = text.includes("denied")
        ? "Skipped"
        : last?.role === "tool"
          ? "Finished"
          : slow
            ? "Working"
            : text.includes("later")
              ? "Later reply"
              : text.includes("count")
                ? `Turns: ${turns}`
                : "Hello there"
      return {
        stream: new ReadableStream({
          async start(controller) {
            if (text.includes("break")) {
              controller.enqueue({
                type: "error",
                error: new Error("Example failure"),
              })
              controller.close()
              return
            }
            if (tool)
              controller.enqueue({
                type: "tool-call",
                toolCallId: crypto.randomUUID(),
                toolName: "clock",
                input: "{}",
              })
            else {
              controller.enqueue({ type: "text-start", id: "a" })
              controller.enqueue({ type: "text-delta", id: "a", delta })
              if (slow)
                await new Promise((resolve) => {
                  const timer = setTimeout(resolve, 10000)
                  abortSignal?.addEventListener(
                    "abort",
                    () => {
                      clearTimeout(timer)
                      resolve(undefined)
                    },
                    { once: true },
                  )
                })
              controller.enqueue({ type: "text-end", id: "a" })
            }
            controller.enqueue({
              type: "finish",
              finishReason: {
                unified: tool ? "tool-calls" : "stop",
                raw: undefined,
              },
              usage: {
                inputTokens: {
                  total: 0,
                  noCache: 0,
                  cacheRead: 0,
                  cacheWrite: 0,
                },
                outputTokens: { total: 0, text: 0, reasoning: 0 },
              },
            })
            controller.close()
          },
        }),
      }
    },
  })
