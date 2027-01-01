# @solidai/ai-sdk

A Solid 2 adapter for AI SDK chat with streaming messages, tool approvals and a send queue.

The @solidai packages are unpublished. Follow the [local registry setup](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

```sh
npm install @solidai/ai-sdk ai@7
```

From the solidai checkout, install dependencies with `npx -y pnpm@12.31.0 install --frozen-lockfile`. Set `OPENAI_API_KEY` in the server environment and run `npx -y pnpm@12.31.0 example:ai-sdk`. Ask “What time?” to approve or deny a server clock read. Request a long story to try Stop. See [the complete example](https://github.com/telicity-ai/solidai/tree/main/examples/ai-sdk) and the Docs quick start for manual installation.

```ts
import { createChat } from "@solidai/ai-sdk"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"

export function useConversation() {
  return createChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  })
}
```

Call useConversation() inside a component. Read chat.messages in JSX, call chat.sendMessage({ text: "Hello" }) on submit, and pass step.request.id to chat.respond(id, approved). Init is read once. Remount for a new id. Automatic sending is opt-in.

The server must check approvals and return tool-output-available or tool-output-denied for each call. Three consecutive automatic decisions with unchanged pending approvals or unchanged final parts stop the loop and set chat.error(). Call chat.regenerate() to replace that reply. The experimental SDK queue is enabled by default. Use queue() and removeQueued(id) to manage waiting messages.

toSteps needs the current status. toSources returns raw citations. Validate URLs before linking. Messages must support structured cloning.

On an Apple M4 with Node 26.15.0, Vitest and jsdom, 50 one-character deltas at 20 ms intervals took 0.43 ms median and 0.95 ms maximum from stream enqueue to Solid effect. The 200 messages included 198 history entries of 256 characters each, the prompt and the reply. No DOM paint or network time was measured.

Minor releases may break APIs during 0.x.
