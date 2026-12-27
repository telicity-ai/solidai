import { AbstractChat, type ChatInit, type ChatState, type ChatStatus, type UIMessage } from "ai"
import { createStore, snapshot } from "solid-js"
// A line-by-line port of the Svelte adapter. Kept as a warning: the UI looks right, but the transport receives an empty message list.
export class NaiveChat extends AbstractChat<UIMessage> {
  view: any
  constructor({ messages = [], ...init }: ChatInit<UIMessage>) {
    const [s, set] = createStore<any>({ messages, status: "ready", error: undefined })
    const state: ChatState<UIMessage> = {
      get messages() { return s.messages }, set messages(m) { set((d: any) => { d.messages = m }) },
      get status() { return s.status as ChatStatus }, set status(v) { set((d: any) => { d.status = v }) },
      get error() { return s.error }, set error(v) { set((d: any) => { d.error = v }) },
      pushMessage: (m) => set((d: any) => { d.messages.push(m) }),
      popMessage: () => set((d: any) => { d.messages.pop() }),
      replaceMessage: (i, m) => set((d: any) => { d.messages[i] = m }),
      snapshot: (v) => snapshot(v as any) as any,
    }
    super({ ...init, state }); this.view = s
  }
}
