import type { UIMessage } from "@tanstack/ai-client"
import { createEffect, createRoot, flush } from "solid-js"
import { expect, test } from "vitest"
import { createChat } from "../src/index"

for (const action of ["stop", "dispose"])
  test(action + " aborts the only active reply", async () => {
    const signals: AbortSignal[] = []
    const { c, d } = createRoot((d) => ({
      d,
      c: createChat({
        threadId: "t",
        connection: {
          async *connect(_, __, signal) {
            if (!signal) throw Error("missing signal")
            signals.push(signal)
            yield {
              type: "RUN_STARTED" as any,
              runId: "r",
              threadId: "t",
              timestamp: 1,
            }
            await new Promise((resolve) =>
              signal.addEventListener("abort", resolve, { once: true }),
            )
          },
        },
      }),
    }))
    flush()
    const started = c.sendMessage("one")
    await expect.poll(() => signals.length).toBe(1)
    await c.sendMessage("two")
    flush()
    expect(c.queue().map((x) => x.content)).toEqual(["two"])
    if (action === "stop") c.stop()
    else d()
    await started
    flush()
    expect(signals.map((s) => s.aborted)).toEqual([true])
    if (action === "stop") {
      expect(c.queue()).toEqual([])
      d()
    }
  })
test("stream cost", async () => {
  const initialMessages: UIMessage<readonly []>[] = Array.from(
    { length: 198 },
    (_, i) => ({
      id: String(i),
      role: "user",
      parts: [{ type: "text", content: "x".repeat(256) }],
    }),
  )
  const samples: number[] = []
  let start = 0
  const { c, d } = createRoot((d) => {
    const c = createChat({
      threadId: "t",
      initialMessages,
      connection: {
        async *connect() {
          const base = {
            runId: "r",
            threadId: "t",
            timestamp: 1,
            messageId: "m",
          }
          yield { type: "RUN_STARTED" as any, ...base }
          yield {
            type: "TEXT_MESSAGE_START" as any,
            role: "assistant",
            ...base,
          }
          for (let i = 0; i < 50; i++) {
            await new Promise((r) => setTimeout(r, 20))
            start = performance.now()
            yield { type: "TEXT_MESSAGE_CONTENT" as any, delta: "x", ...base }
          }
          yield { type: "TEXT_MESSAGE_END" as any, ...base }
          yield { type: "RUN_FINISHED" as any, ...base }
        },
      },
    })
    createEffect(
      () => {
        const p = c.messages[199]?.parts[0]
        return p?.type === "text" ? p.content : ""
      },
      (value) => {
        if (value) samples.push(performance.now() - start)
      },
    )
    return { c, d }
  })
  flush()
  await c.sendMessage("go")
  flush()
  d()
  expect(samples).toHaveLength(50)
  samples.sort((a, b) => a - b)
  console.log(
    "ms median/max",
    ((samples[24] ?? 0) + (samples[25] ?? 0)) / 2,
    samples.at(-1),
  )
})
