import type { UIMessage } from "ai"
import { createEffect, createRoot, flush } from "solid-js"
import { expect, test } from "vitest"
import { createChat } from "../src/index"

test("stream cost", async () => {
  const messages: UIMessage[] = Array.from({ length: 198 }, (_, i) => ({
    id: String(i),
    role: "user",
    parts: [{ type: "text", text: "x".repeat(256) }],
  }))
  const samples: number[] = []
  let start = 0
  const { c, d } = createRoot((d) => {
    const c = createChat({
      messages,
      transport: {
        async reconnectToStream() {
          return null
        },
        async sendMessages() {
          return new ReadableStream({
            async start(controller) {
              controller.enqueue({ type: "text-start", id: "t" })
              for (let i = 0; i < 50; i++) {
                await new Promise((r) => setTimeout(r, 20))
                start = performance.now()
                controller.enqueue({ type: "text-delta", id: "t", delta: "x" })
              }
              controller.close()
            },
          })
        },
      },
    })
    createEffect(
      () => {
        const p = c.messages[199]?.parts[0]
        return p?.type === "text" ? p.text : ""
      },
      (value) => {
        if (value) samples.push(performance.now() - start)
      },
    )
    return { c, d }
  })
  flush()
  await c.sendMessage({ text: "go" })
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
