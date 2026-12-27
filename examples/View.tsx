import type { Step } from "@solidual/core"
import { Show } from "solid-js"
import { Approval, ApprovalTitle } from "~/components/agent/approval"
import { Message, MessageContent } from "~/components/agent/message"
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/components/agent/message-scroller"
import { PromptInput } from "~/components/agent/prompt-input"
import { Reasoning } from "~/components/agent/reasoning"
import { StreamText } from "~/components/agent/stream-text"
import { Tool } from "~/components/agent/tool"
import { Trace } from "~/components/agent/trace"

export function View<M extends { id: string; role: string }>(props: {
  messages: readonly M[]
  status: "ready" | "submitted" | "streaming" | "error"
  error?: Error | null
  blocked: boolean
  text: (message: M) => string
  steps: (message: M) => Step[]
  respond: (id: string, ok: boolean) => boolean
  send: (text: string) => Promise<unknown>
  stop: () => void
}) {
  const busy = () =>
    props.status === "submitted" || props.status === "streaming"
  return (
    <main class="mx-auto max-w-xl space-y-4 p-3">
      <h1>Clock example</h1>
      <MessageScrollerProvider autoScroll>
        <MessageScroller class="h-[55dvh]">
          <MessageScrollerViewport>
            <MessageScrollerContent messages={props.messages}>
              {(message) => (
                <Message
                  from={message().role === "user" ? "user" : "assistant"}
                >
                  <MessageContent>
                    <Trace
                      steps={props.steps(message())}
                      renderStep={(step) => (
                        <Show
                          when={step().kind === "reasoning"}
                          fallback={
                            <>
                              <Tool step={step()} defaultOpen />
                              <Show when={step().request}>
                                <Approval
                                  state={step().state}
                                  request={step().request}
                                  onRespond={(ok) => {
                                    const id = step().request?.id
                                    if (!id || !props.respond(id, ok))
                                      throw Error("Request unavailable")
                                  }}
                                >
                                  <ApprovalTitle>
                                    Read server time?
                                  </ApprovalTitle>
                                </Approval>
                              </Show>
                            </>
                          }
                        >
                          <Reasoning
                            state={step().state}
                            text={String(step().output ?? "")}
                          />
                        </Show>
                      )}
                    />
                    <StreamText
                      text={props.text(message())}
                      streaming={busy() && message() === props.messages.at(-1)}
                    />
                  </MessageContent>
                </Message>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
      <Show when={props.error}>
        <p role="alert">Reply failed. Try again.</p>
      </Show>
      <PromptInput
        status={props.status}
        disabled={busy() || props.blocked}
        disabledReason={
          props.blocked
            ? "Answer the request first."
            : "Wait for the reply or stop it."
        }
        onSubmit={props.send}
        onStop={props.stop}
      />
    </main>
  )
}
