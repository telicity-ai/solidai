Follows the reply, keeps your place

## Example

```tsx
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "~/components/agent/message-scroller"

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
```

## Parts

- `MessageScrollerProvider`
- `MessageScroller`
- `MessageScrollerViewport`
- `MessageScrollerContent`
- `MessageScrollerItem`
- `MessageScrollerButton`

## Props

| Name                      | Type                              | Default       | Description                                                                                             |
| ------------------------- | --------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| `autoScroll`              | `boolean`                         | false         | Follow new content until the reader scrolls up.                                                         |
| `defaultScrollPosition`   | `"start", "end" or "last-anchor"` | "end"         | Choose where to open.                                                                                   |
| `scrollEdgeThreshold`     | `number`                          | 8             | Distance to an edge in pixels.                                                                          |
| `scrollPreviousItemPeek`  | `number`                          | 64            | Space above the anchored question.                                                                      |
| `scrollMargin`            | `number`                          | 0             | Offset for jumps in pixels.                                                                             |
| `preserveScrollOnPrepend` | `boolean`                         | true          | Keep the viewport steady when adding history.                                                           |
| `messages`                | `readonly T[]`                    | —             | On Content, provide unique string IDs and a child function that reads message(). Omit for manual items. |
| `anchor`                  | `(message: T) => boolean`         | —             | On Content with messages, bring a matching new message into view. Use it for the person's own messages. |
| `spacerClass`             | `string`                          | —             | Style the spacer after the log.                                                                         |
| `messageId`               | `string`                          | —             | Identify a manual Item.                                                                                 |
| `scrollAnchor`            | `boolean`                         | false         | Anchor a manual Item on append.                                                                         |
| `direction`               | `"start" or "end"`                | "end"         | Choose First or Latest on the button.                                                                   |
| `behavior`                | `"smooth", "instant" or "auto"`   | "smooth"      | Set the jump behavior.                                                                                  |
| `as`                      | `ValidComponent`                  | div or button | Change a DOM part and forward its ref.                                                                  |
| `class`                   | `string`                          | —             | Merge classes on any DOM part. Native attributes pass through.                                          |

## Accessibility

The named viewport is a keyboard-focusable region. Content is a log. Set aria-busy to true during streaming. Inactive buttons are hidden. Jumps respect reduced motion.
