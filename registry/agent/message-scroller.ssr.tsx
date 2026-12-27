import "~/demo.css"
import { generateHydrationScript, hydrate, renderToString } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { Marker } from "./marker"
import { Message, MessageActions, MessageContent } from "./message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "./message-scroller"
import { PromptInput } from "./prompt-input"
import { StreamText } from "./stream-text"

const source = "Example [link](/x) <img src=x>\n\n```js\nhello\n```"
function Conversation(props: { text: string }) {
  return (
    <>
      <MessageScrollerProvider>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent messages={[{ id: "a", text: props.text }]}>
              {(m) => (
                <Message from="assistant">
                  <MessageContent>
                    <StreamText text={m().text} streaming />
                  </MessageContent>
                  <MessageActions>
                    <button type="button">Retry</button>
                  </MessageActions>
                </Message>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <Marker>Example</Marker>
      <PromptInput disabled onSubmit={() => {}} />
    </>
  )
}
export function run() {
  if (import.meta.env.SSR)
    return (
      generateHydrationScript() +
      "<main>" +
      renderToString(() => <Conversation text={source} />) +
      "</main>"
    )
  const host = document.querySelector("main")
  if (!host) throw Error("Missing host")
  const first = host.querySelector("pre")
  const [text, set] = createSignal(source)
  hydrate(() => <Conversation text={text()} />, host)
  set(`${source}\n\nAfter`)
  flush()
  return (
    !!first &&
    first === host.querySelector("pre") &&
    host.querySelector("p:last-child")?.textContent === "After"
  )
}
