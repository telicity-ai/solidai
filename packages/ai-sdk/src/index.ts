import {
  AbstractChat,
  type ChatInit,
  type ChatState,
  type ChatStatus,
  isToolUIPart,
  type UIMessage,
} from "ai"
import { createSignal, createStore, onCleanup, reconcile } from "solid-js"

class SolidChatState<M extends UIMessage> implements ChatState<M> {
  // Plain fields are the source of truth. Solid 2 reads lag writes until the
  // next flush, and AbstractChat reads right after it writes.
  #messages: M[]
  #status: ChatStatus = "ready"
  #error: Error | undefined
  readonly view: { messages: M[] }
  readonly statusView: () => ChatStatus
  readonly errorView: () => Error | undefined
  readonly queueView: () => M[]
  #publish: () => void
  #setStatus: (value: ChatStatus) => void
  #setError: (value: Error | undefined) => void
  #queue: M[] = []
  #setQueue: (value: M[]) => void

  constructor(initial: M[]) {
    this.#messages = initial
    const [view, setView] = createStore<{ messages: M[] }>({
      messages: structuredClone(initial),
    })
    const [status, setStatus] = createSignal<ChatStatus>("ready")
    const [error, setError] = createSignal<Error | undefined>(undefined)
    const [queue, setQueue] = createSignal<M[]>([])
    this.view = view
    this.queueView = queue
    this.#setQueue = (value) => setQueue(() => value)
    this.statusView = status
    this.errorView = error
    // The SDK mutates the streaming message in place, so hand the store a copy.
    this.#publish = () =>
      setView((draft) => {
        reconcile(structuredClone(this.#messages), "id")(draft.messages)
      })
    this.#setStatus = (value) => setStatus(() => value)
    this.#setError = (value) => setError(() => value)
  }

  get messages() {
    return this.#messages
  }
  set messages(next: M[]) {
    this.#messages = next
    this.#publish()
  }
  get status() {
    return this.#status
  }
  set status(next: ChatStatus) {
    this.#status = next
    this.#setStatus(next)
  }
  get error() {
    return this.#error
  }
  set error(next: Error | undefined) {
    this.#error = next
    this.#setError(next)
  }

  // `ai` looks for this name on the state. Without it the queue lives in a plain field the UI cannot follow.
  get experimental_queuedMessages() {
    return this.#queue
  }
  set experimental_queuedMessages(next: M[]) {
    this.#queue = next
    this.#setQueue(next)
  }

  pushMessage = (message: M) => {
    this.messages = [...this.#messages, message]
  }
  popMessage = () => {
    this.messages = this.#messages.slice(0, -1)
  }
  replaceMessage = (index: number, message: M) => {
    this.messages = this.#messages.map((m, i) =>
      i === index ? structuredClone(message) : m,
    )
  }
  snapshot = <T>(value: T): T => structuredClone(value)
}

class SolidChat<M extends UIMessage> extends AbstractChat<M> {
  readonly solid: SolidChatState<M>
  constructor({ messages = [], ...init }: ChatInit<M>) {
    const state = new SolidChatState<M>(messages)
    const decide = init.sendAutomaticallyWhen
    let previous: string | undefined
    let count = 0
    super({
      ...init,
      state,
      sendAutomaticallyWhen:
        decide &&
        (async (context) => {
          if (!(await decide(context))) {
            count = 0
            return false
          }
          const last = context.messages.at(-1)
          // Extra prose is not progress while the same tool answers remain unresolved.
          const pending = last?.parts.filter(
            (p) => isToolUIPart(p) && p.state === "approval-responded",
          )
          const key = JSON.stringify(pending?.length ? pending : last?.parts)
          count = key === previous ? count + 1 : 1
          previous = key
          if (count < 3) return true
          void this.stop()
          const error = new Error(
            "Automatic sending stopped after three decisions without progress",
          )
          this.setStatus({ status: "error", error })
          init.onError?.(error)
          count = 0
          return false
        }),
    })
    this.solid = state
  }
}

export function createChat<M extends UIMessage = UIMessage>(
  init: ChatInit<M> = {},
) {
  // Without the queue a second send opens a second request, and stop() ends only the newer one.
  const chat = new SolidChat<M>({ experimental_queue: true, ...init })
  const submitting = new Set<string>()
  onCleanup(() => void chat.stop())
  return {
    get messages() {
      return chat.solid.view.messages
    },
    status: chat.solid.statusView,
    error: chat.solid.errorView,
    /** Messages that wait for the current reply or for an approval. */
    queue: chat.solid.queueView,
    removeQueued: chat.experimental_removeQueuedMessage,
    sendMessage: chat.sendMessage,
    regenerate: chat.regenerate,
    stop: chat.stop,
    addToolOutput: chat.addToolOutput,
    /** Answers the approval whose id is `step.request.id`. Returns false when it is unknown or already answered. */
    respond(id: string, approved: boolean, reason?: string): boolean {
      const open =
        !submitting.has(id) &&
        !!chat.messages
          .at(-1)
          ?.parts.some(
            (part) =>
              isToolUIPart(part) &&
              part.state === "approval-requested" &&
              !part.approval.isAutomatic &&
              part.approval.id === id,
          )
      if (open) {
        submitting.add(id)
        void Promise.resolve(
          chat.addToolApprovalResponse({ id, approved, reason }),
        ).finally(() => submitting.delete(id))
      }
      return open
    },
  }
}

export type Chat<M extends UIMessage = UIMessage> = ReturnType<
  typeof createChat<M>
>
export { type ToStepsOptions, toSources, toSteps } from "./steps.js"
