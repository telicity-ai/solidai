import type { Step } from "@solidual/core"
import { Show } from "solid-js"
import {
  Approval,
  ApprovalPreview,
  ApprovalTitle,
} from "~/components/agent/approval"
import { Message, MessageContent } from "~/components/agent/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/components/agent/message-scroller"
import { PromptInput } from "~/components/agent/prompt-input"
import { Reasoning } from "~/components/agent/reasoning"
import { StreamText } from "~/components/agent/stream-text"
import { Tool } from "~/components/agent/tool"
import { Trace } from "~/components/agent/trace"

type Respond = (id: string, ok: boolean) => boolean

// Ask first. The result shows once the person has approved.
function StepView(props: { step: Step; respond: Respond }) {
  const request = () => props.step.request
  return (
    <Show
      when={props.step.kind !== "reasoning"}
      fallback={
        <Reasoning
          state={props.step.state}
          text={String(props.step.output ?? "")}
        />
      }
    >
      <Show when={request()}>
        <Approval
          state={props.step.state}
          request={request()}
          onRespond={(ok) => {
            const id = request()?.id
            if (!id || !props.respond(id, ok))
              throw Error("Request unavailable")
          }}
        >
          <ApprovalTitle>Read server time?</ApprovalTitle>
          <ApprovalPreview>
            {`clock(${JSON.stringify(props.step.input ?? {})})`}
          </ApprovalPreview>
        </Approval>
      </Show>
      <Show when={!request() || request()?.answer === "approved"}>
        <Tool step={props.step} defaultOpen />
      </Show>
    </Show>
  )
}

export function View<M extends { id: string; role: string }>(props: {
  messages: readonly M[]
  status: "ready" | "submitted" | "streaming" | "error"
  error?: Error | null
  queued: number
  text: (message: M) => string
  steps: (message: M) => Step[]
  respond: Respond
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
            <MessageScrollerContent
              messages={props.messages}
              anchor={(message) => message.role === "user"}
            >
              {(message) => (
                <Show
                  when={message().role === "user"}
                  fallback={
                    <Message from="assistant">
                      <MessageContent class="space-y-3">
                        <Trace
                          steps={props.steps(message())}
                          renderStep={(step) => (
                            <StepView step={step()} respond={props.respond} />
                          )}
                        />
                        <StreamText
                          text={props.text(message())}
                          streaming={
                            busy() && message().id === props.messages.at(-1)?.id
                          }
                        />
                      </MessageContent>
                    </Message>
                  }
                >
                  <Message from="user">
                    <MessageContent>{props.text(message())}</MessageContent>
                  </Message>
                </Show>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <Show when={props.error}>
        <p role="alert">Reply failed. Try again.</p>
      </Show>
      <Show when={props.queued}>
        <p role="status" class="text-sm text-muted-foreground">
          {props.queued} queued
        </p>
      </Show>
      <PromptInput
        status={props.status}
        onSubmit={props.send}
        onStop={props.stop}
      />
    </main>
  )
}
