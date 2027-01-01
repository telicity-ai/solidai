# @solidai/tanstack-ai

Connect TanStack AI chat to Solid 2 and respond to tool requests from parent and child agents.

The @solidai packages are unpublished. Follow the [local registry setup](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

```sh
npm install @solidai/tanstack-ai @tanstack/ai-client@1
```

From the solidai checkout, install dependencies with `npx -y pnpm@12.31.0 install --frozen-lockfile`. Set `OPENAI_API_KEY` in the server environment and run `npx -y pnpm@12.31.0 example:tanstack-ai`. Ask “What time?” to approve or deny a server clock read. Request a long story to try Stop. See [the complete example](https://github.com/telicity-ai/solidai/tree/main/examples/tanstack-ai) and the Docs quick start for manual installation.

Options are read once. Remount when the thread changes.

```tsx
import { createChat } from "@solidai/tanstack-ai"
import { fetchServerSentEvents } from "@tanstack/ai-client"
import { Show } from "solid-js"

export function Thread(props: { threadId: string }) {
  return (
    <Show when={props.threadId} keyed>
      {(threadId) => {
        const chat = createChat({
          threadId,
          connection: fetchServerSentEvents("/api/chat"),
        })
        return (
          <button type="button" onClick={() => chat.sendMessage("Hello")}>
            Send
          </button>
        )
      }}
    </Show>
  )
}
```

Read chat.messages in JSX. Pass chat.status() to toSteps. Answer a tool request with chat.respond(step.request.id, approved). Routed child agents use the same method. A failed submission can be answered again when the interrupt returns with error status.

The server must check approvals and forward resume and parentRunId to chat. For example, after validating the request and choosing server tools:

```ts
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
```

Use the adapter’s sendMessage during approvals. The raw client rejects those sends. queue() includes held messages. removeQueued(id) cancels one. Held sends run in order after all answers and the reply finish. If one fails, the rest wait for the next sendMessage. They live in memory and are discarded on stop or disposal. The client handles transcript persistence. Use the raw client for approvals requiring extra payloads.

On an Apple M4 with Node 26.15.0, Vitest and jsdom, 50 one-character deltas at 20 ms intervals took 0.40 ms median and 2.24 ms maximum from connection yield to Solid effect. The 200 messages included 198 history entries of 256 characters each, the prompt and the reply. No DOM paint or network time was measured.

Minor releases may break APIs during 0.x.
