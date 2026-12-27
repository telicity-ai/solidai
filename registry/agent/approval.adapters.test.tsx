import { render } from "@solidjs/web"
import * as AI from "@solidual/ai-sdk"
import type { Step } from "@solidual/core"
import * as TS from "@solidual/tanstack-ai"
import { type Accessor, flush } from "solid-js"
import { afterEach, expect, test } from "vitest"
// Resolve the server from the adapter workspace that owns the dev dependency.
import {
  type AnyTextAdapter,
  chat,
  defineAgent,
  toolDefinition,
} from "../../packages/tanstack-ai/node_modules/@tanstack/ai"
import { Approval, ApprovalTitle } from "./approval"
import { Subagent } from "./subagent"
import { Trace } from "./trace"

const host = document.createElement("div")
let dispose: () => void
afterEach(() => {
  dispose()
  host.remove()
})
function mount(
  setup: () => {
    steps: () => Step[]
    respond: (id: string, ok: boolean) => boolean
  },
) {
  document.body.append(host)
  dispose = render(() => {
    const view = setup()
    function draw(step: Accessor<Step>) {
      return (
        <Approval
          state={step().state}
          request={step().request}
          onRespond={(ok) => {
            const id = step().request?.id
            if (!id || !view.respond(id, ok)) throw Error("unknown request")
          }}
        >
          <ApprovalTitle>{step().title}</ApprovalTitle>
        </Approval>
      )
    }
    return (
      <Trace
        steps={view.steps()}
        renderStep={(step) =>
          step().kind === "subagent" ? (
            <Subagent step={step()} open renderStep={draw} />
          ) : (
            draw(step)
          )
        }
      />
    )
  }, host)
  flush()
}
function click(ok: boolean, index = 0) {
  flush()
  const b = host.querySelectorAll<HTMLButtonElement>(
    ok ? "[data-response=approve]" : "[data-response=deny]",
  )[index]
  if (!b) throw Error("Missing button")
  expect(b.disabled).toBe(false)
  b.click()
  flush()
}
function states() {
  flush()
  return Array.from(
    host.querySelectorAll<HTMLElement>("[data-slot=approval]"),
    (x) => x.dataset.state,
  )
}
for (const offline of [false, true])
  test(`AI SDK answers in a nested trace, connection failure: ${offline}`, async () => {
    let c!: AI.Chat
    const sent: unknown[][] = []
    let round = 0
    mount(() => {
      c = AI.createChat({
        sendAutomaticallyWhen: ({ messages }) =>
          messages
            .at(-1)
            ?.parts.filter(
              (p) => "state" in p && p.state === "approval-responded",
            ).length === 2,
        transport: {
          async reconnectToStream() {
            return null
          },
          async sendMessages({ messages }) {
            sent.push(
              messages
                .at(-1)
                ?.parts.map((p) =>
                  "approval" in p ? p.approval : undefined,
                ) ?? [],
            )
            const ask = messages.at(-1)?.role === "user"
            if (ask) round++
            if (offline && sent.length === 2) throw Error("offline")
            return new ReadableStream({
              start(controller) {
                controller.enqueue({ type: "start", messageId: "a" })
                for (const id of ["1", "2"]) {
                  const toolCallId = `c${id}`
                  if (ask) {
                    controller.enqueue({
                      type: "tool-input-available",
                      toolName: "example",
                      input: {},
                      toolCallId,
                    })
                    controller.enqueue({
                      type: "tool-approval-request",
                      approvalId: `p${id}-${round}`,
                      toolCallId,
                    })
                  } else
                    controller.enqueue(
                      id === "1"
                        ? {
                            type: "tool-output-available",
                            output: "ok",
                            toolCallId,
                          }
                        : { type: "tool-output-denied", toolCallId },
                    )
                }
                controller.enqueue({ type: "finish" })
                controller.close()
              },
            })
          },
        },
      })
      return {
        respond: c.respond,
        steps: () => [
          {
            id: "parent",
            kind: "subagent",
            state: "running",
            title: "Example",
            steps: c.messages.flatMap((m) =>
              AI.toSteps(m, { status: c.status() }),
            ),
          },
        ],
      }
    })
    await c.sendMessage({ text: "go" })
    await expect.poll(states).toEqual(["waiting", "waiting"])
    click(true)
    await expect.poll(states).toEqual(["queued", "waiting"])
    expect(sent).toHaveLength(1)
    click(false, 1)
    if (offline) {
      await expect.poll(() => c.error()?.message).toBe("offline")
      await c.regenerate()
      await expect.poll(states).toEqual(["waiting", "waiting"])
      click(true)
      await expect.poll(states).toEqual(["queued", "waiting"])
      click(false, 1)
    }
    await expect.poll(states).toEqual(["done", "stopped"])
    expect(sent.at(-1)).toMatchObject([
      { id: `p1-${round}`, approved: true },
      { id: `p2-${round}`, approved: false },
    ])
  })
for (const mode of ["nested", "offline", "pair"]) {
  test(`TanStack AI ${mode}`, async () => {
    const count = mode === "pair" ? 2 : 1
    const ran: unknown[] = []
    let calls = 0
    const def = toolDefinition({
      name: "migrate",
      description: "Run it",
      inputSchema: { type: "object", properties: { env: { type: "string" } } },
      needsApproval: true,
    })
    const tool = def.server(async (input: unknown) => {
      ran.push(input)
      return "ok"
    })
    const adapter = {
      kind: "text",
      name: "fake",
      model: "fake",
      "~types": {},
      structuredOutput: async () => ({}),
      async *chatStream(o: { messages: { role: string }[]; runId?: string }) {
        calls++
        const base = {
          threadId: "t",
          runId: o.runId ?? "r",
          timestamp: 1,
          model: "fake",
        }
        yield { type: "RUN_STARTED", ...base }

        if (calls > 1 || o.messages.some((m) => m.role === "tool")) {
          yield {
            type: "TEXT_MESSAGE_START",
            messageId: "m2",
            role: "assistant",
            ...base,
          }
          yield {
            type: "TEXT_MESSAGE_CONTENT",
            messageId: "m2",
            delta: "Finished",
            ...base,
          }
          yield { type: "TEXT_MESSAGE_END", messageId: "m2", ...base }
          yield { type: "RUN_FINISHED", finishReason: "stop", ...base }
        } else {
          for (let i = 1; i <= count; i++) {
            yield {
              type: "TOOL_CALL_START",
              toolCallId: `c${i}`,
              toolCallName: "migrate",
              toolName: "migrate",
              index: i - 1,
              ...base,
            }
            yield {
              type: "TOOL_CALL_ARGS",
              toolCallId: `c${i}`,
              delta: '{"env":"staging"}',
              ...base,
            }
            yield {
              type: "TOOL_CALL_END",
              toolCallId: `c${i}`,
              toolName: "migrate",
              ...base,
            }
          }
          yield { type: "RUN_FINISHED", finishReason: "tool_calls", ...base }
        }
      },
    } as unknown as AnyTextAdapter
    const child = defineAgent({
      name: "worker",
      description: "Run tool",
      run: (ctx) =>
        chat({
          adapter,
          tools: [tool],
          messages: ctx.messages,
          threadId: ctx.threadId,
          runId: ctx.runId,
          parentRunId: ctx.parentRunId,
          subagentRunId: ctx.subagentRunId,
          resume: ctx.resume,
        }),
    })

    let failed = false
    const connection: NonNullable<
      Parameters<typeof TS.createChat>[0]["connection"]
    > = {
      connect: (messages, _d, _s, ctx) => {
        if (!ctx) throw Error("Missing run context")
        if (mode === "offline" && ctx.resume && !failed) {
          failed = true
          throw Error("offline")
        }
        return chat({
          adapter,
          subagents:
            mode === "nested"
              ? { agents: [child], router: () => "worker" }
              : undefined,
          messages,
          tools: [tool],
          threadId: ctx.threadId,
          runId: ctx.runId,
          parentRunId: ctx.parentRunId,
          resume: ctx.resume,
        })
      },
    }

    let c!: TS.Chat
    mount(() => {
      c = TS.createChat({ threadId: "t", connection })
      return {
        respond: c.respond,
        steps: () =>
          c.messages.flatMap((m) => TS.toSteps(m, { status: c.status() })),
      }
    })
    await c.sendMessage("go")
    await expect.poll(states).toEqual(Array(count).fill("waiting"))
    click(true)
    if (mode === "offline") {
      await expect.poll(() => c.error()?.message).toBe("offline")
      await expect.poll(states).toEqual(["waiting"])
      click(true)
    }
    if (mode === "pair") {
      await expect.poll(states).toEqual(["queued", "waiting"])
      expect(ran).toHaveLength(0)
      click(false, 1)
    }
    await expect
      .poll(states)
      .toEqual(mode === "pair" ? ["done", "stopped"] : ["done"])
    expect(ran).toHaveLength(1)
  })
}
