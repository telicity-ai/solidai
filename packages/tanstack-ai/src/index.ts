import {
  type AnyClientTool,
  ChatClient,
  type ChatClientOptions,
  type InferredClientContext,
  type QueuedMessage,
  type SendMessageOptions,
  type ToolCallPart,
  type UIMessage,
} from "@tanstack/ai-client"
import { createSignal, createStore, onSettled, reconcile } from "solid-js"
import { clonePlain } from "./clone.js"

export function createChat<
  const T extends readonly AnyClientTool[] = readonly [],
  C = InferredClientContext<T>,
>(options: ChatClientOptions<T, C>) {
  // Options are read once. Remount (for example with <Show keyed>) to change the thread.
  const client = new ChatClient<T, C, readonly []>(options)
  const first = client.getSnapshot()
  const [view, setView] = createStore<{ messages: UIMessage<T>[] }>({
    messages: clonePlain(first.messages) as UIMessage<T>[],
  })
  const [snap, setSnap] = createSignal(first, { ownedWrite: true })

  // With several approvals open, the client holds each answer until all of them are in, and the
  // message does not show it yet. Remember it here so the person sees that the answer was taken.
  const answers = new Map<string, boolean>()
  const copy = (messages: ReadonlyArray<UIMessage<T>>): UIMessage<T>[] => {
    const next = clonePlain(messages) as UIMessage<T>[]
    const mark = (message: UIMessage) => {
      for (const part of message.parts) {
        if (part.type === "subagent")
          (part.subagent.messages as UIMessage<T>[]).forEach(mark)
        const approval =
          part.type === "tool-call"
            ? (part as ToolCallPart).approval
            : undefined
        if (
          approval &&
          approval.approved === undefined &&
          answers.has(approval.id)
        )
          approval.approved = answers.get(approval.id)
      }
    }
    next.forEach(mark)
    return next
  }

  type Send = [
    content: QueuedMessage["content"],
    body?: Record<string, unknown>,
    options?: SendMessageOptions,
  ]
  const pending = new Map<string, { item: QueuedMessage; args: Send }>()
  const [held, setHeld] = createSignal<QueuedMessage[]>([])
  const publish = () => setHeld(Array.from(pending.values(), (p) => p.item))
  let draining = false
  let heldCount = 0
  // After a failure the rest stays held, like the AI SDK queue. Only a new send by the person (`retry`) moves it again.
  const drain = async (retry = false) => {
    if (draining) return
    draining = true
    try {
      while (pending.size) {
        const current = client.getSnapshot()
        const idle =
          current.status === "ready" || (retry && current.status === "error")
        if (
          !idle ||
          current.interruptState.hasPendingInterrupts ||
          current.interruptState.resuming ||
          current.isLoading
        )
          return
        const next = pending.values().next().value
        if (!next) return
        retry = false
        pending.delete(next.item.id)
        publish()
        // The client already reports the failure through error() and onError.
        await client.sendMessage(...next.args).catch(() => {})
      }
    } finally {
      draining = false
    }
  }
  const sync = () => {
    const next = client.getSnapshot()
    // A rejected answer opens the request again.
    for (const id of answers.keys()) {
      const item = next.interruptState.interrupts.find((i) => i.id === id)
      if (!item || item.status === "error") answers.delete(id)
    }
    setSnap(() => next)
    if (pending.size) queueMicrotask(() => void drain())
    // Not structuredClone: a subagent part carries a stop() function, which it cannot copy.
    setView((draft) => {
      reconcile(copy(next.messages), "id")(draft.messages)
    })
  }

  // The client owns connections and timers, so start it only once the view exists.
  onSettled(() => {
    const off = client.subscribeSnapshot(sync)
    client.attach()
    sync()
    return () => {
      pending.clear()
      off()
      client.detach()
      client.dispose()
    }
  })

  return {
    client,
    get messages() {
      return view.messages
    },
    status: () => snap().status,
    error: () => snap().error,
    queue: () => [...snap().queue, ...held()],
    removeQueued(id: string) {
      if (pending.delete(id)) publish()
      else client.cancelQueued(id)
    },
    blocked: () => snap().interruptState.hasPendingInterrupts,
    async sendMessage(...args: Send) {
      const [content] = args
      if (typeof content === "string" && !content.trim()) return
      const state = client.getSnapshot().interruptState
      if (
        !pending.size &&
        !draining &&
        !state.hasPendingInterrupts &&
        !state.resuming
      )
        return client.sendMessage(...args)
      // Not crypto.randomUUID: it is missing on plain http, such as a phone on the local network.
      const id = `held-${++heldCount}`
      pending.set(id, { item: { id, content, createdAt: Date.now() }, args })
      publish()
      queueMicrotask(() => void drain(true))
    },
    stop() {
      pending.clear()
      publish()
      client.stop()
    },
    /** Answers the approval whose id is `step.request.id`. Returns false when it is unknown or already answered. */
    respond(id: string, approved: boolean): boolean {
      const hit = client.getInterrupts().find((item) => item.id === id)
      if (
        !hit ||
        !("resolveInterrupt" in hit) ||
        !["tool-approval", "server-tool-approval"].includes(hit.kind) ||
        answers.has(id) ||
        (hit.status !== "pending" && hit.status !== "error")
      )
        return false
      answers.set(id, approved)
      ;(hit.resolveInterrupt as (approved: boolean) => void)(approved)
      sync()
      return true
    },
  }
}

export type Chat<
  T extends readonly AnyClientTool[] = readonly [],
  C = InferredClientContext<T>,
> = ReturnType<typeof createChat<T, C>>
export { type ToStepsOptions, toSteps } from "./steps.js"
