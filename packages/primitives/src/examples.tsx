import {
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerRoot,
  MessageScrollerViewport,
} from "./message-scroller"
export function MessagesExample() {
  return (
    <MessageScrollerProvider autoScroll>
      <MessageScrollerRoot>
        <MessageScrollerViewport style="height:20rem;overflow:auto">
          <MessageScrollerContent>
            <MessageScrollerItem messageId="example">
              Example message
            </MessageScrollerItem>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScrollerRoot>
    </MessageScrollerProvider>
  )
}
