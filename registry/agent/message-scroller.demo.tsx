import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/registry/agent/message-scroller"

const messages = Array.from({ length: 500 }, (_, i) => ({
  id: String(i),
  text: `Example message ${i + 1}`,
}))
export default function Example() {
  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="start">
      <MessageScroller class="text-sm">
        <MessageScrollerViewport>
          <MessageScrollerContent messages={messages}>
            {(message) => <p>{message().text}</p>}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
