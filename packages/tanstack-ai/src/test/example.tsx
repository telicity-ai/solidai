import { createChat } from "@solidual/tanstack-ai"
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
