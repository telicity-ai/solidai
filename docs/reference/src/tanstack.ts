// Reference only. Verified in this folder with `npm test`. Port it into the package named in docs/packages.md.
import { ChatClient, type ChatClientOptions, type ChatClientSnapshot, type ToolCallPart, type UIMessage } from "@tanstack/ai-client"
import { createSignal, createStore, onSettled, reconcile } from "solid-js"
import { clonePlain } from "./clone"

export function createChat(options: ChatClientOptions) {
  // Options are read once. Remount (for example with <Show keyed>) to change the thread.
  const client = new ChatClient(options)
  const first = client.getSnapshot()
  const [view, setView] = createStore<{ messages: UIMessage[] }>({ messages: clonePlain(first.messages) as UIMessage[] })
  const [snap, setSnap] = createSignal<ChatClientSnapshot>(first, { ownedWrite: true })

  // With several approvals open, the client holds each answer until all of them are in, and the
  // message does not show it yet. Remember it here so the person sees that the answer was taken.
  const answers = new Map<string, boolean>()
  const copy = (messages: ReadonlyArray<UIMessage>): UIMessage[] => {
    const next = clonePlain(messages) as UIMessage[]
    const mark = (message: UIMessage) => {
      for (const part of message.parts) {
        if (part.type === "subagent") (part.subagent.messages as UIMessage[]).forEach(mark)
        const approval = part.type === "tool-call" ? (part as ToolCallPart).approval : undefined
        if (approval && approval.approved === undefined && answers.has(approval.id)) approval.approved = answers.get(approval.id)
      }
    }
    next.forEach(mark)
    return next
  }

  const sync = () => {
    const next = client.getSnapshot()
    // A rejected answer opens the request again.
    for (const item of next.interruptState.interrupts) if (item.status === "error") answers.delete(item.id)
    setSnap(() => next)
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
      off()
      client.detach()
      client.dispose()
    }
  })

  return {
    client,
    get messages() { return view.messages },
    status: () => snap().status,
    error: () => snap().error,
    queue: () => snap().queue,
    /** While true, sendMessage() throws: the client takes no new message until the approvals are answered. */
    blocked: () => snap().interruptState.hasPendingInterrupts,
    sendMessage: client.sendMessage.bind(client),
    stop: () => client.stop(),
    /** Answers the approval whose id is `step.request.id`. Returns false when it is unknown or already answered. */
    respond(id: string, approved: boolean): boolean {
      const hit = client.getInterrupts().find((item) => item.id === id)
      if (!hit || !("resolveInterrupt" in hit) || (hit.status !== "pending" && hit.status !== "error")) return false
      answers.set(id, approved)
      ;(hit.resolveInterrupt as (approved: boolean) => void)(approved)
      sync()
      return true
    },
  }
}
