# Solid 2 primitives

Unstyled ESM parts for Solid 2. Minor releases may change the API during 0.x.
The examples in [src/examples.tsx](src/examples.tsx) are type checked.

Each DOM part accepts native props, a ref and `as` (a tag or forwarding component).
Keep the same semantics and forward the ref. Each has a kebab-case `data-slot`.
The root slot drops the Root suffix.

## Message scroller

Import from `@solidual/primitives/message-scroller`. Prefix these names with
`MessageScroller`. Root also exports as MessageScroller.

| Part     | Props and defaults                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| Provider | autoScroll false, defaultScrollPosition "end", scrollEdgeThreshold 8, scrollPreviousItemPeek 64, scrollMargin 0 |
| Root     | div                                                                                                             |
| Viewport | div, preserveScrollOnPrepend true, role region, aria-label Messages, tabindex 0                                 |
| Content  | div, role log, aria-relevant additions, spacerClass unset                                                       |
| Item     | div, messageId unset, scrollAnchor false                                                                        |
| Button   | button, type button, direction "end" or "start", behavior "smooth", text "Scroll to end" or "Scroll to start"   |

Set a height and overflow on Viewport. Put one Content inside. Use stable direct
children in vertical order. Set aria-busy on Content while streaming.
Open at start, end or last-anchor. The last option shows the last question with
a peek above it, or the end if its reply fits. An appended anchor reserves space
until the answer fills the viewport. With autoScroll, growth then follows the
end. Scroll up to pause. Return to the end to resume.

Root and Viewport expose data-pending-scroll before positioning,
data-autoscrolling during a jump and data-scrollable with space-separated
start and end values. Item exposes data-message-id and data-scroll-anchor
(true or false). Button exposes data-active (true or false) and data-direction.
Inactive buttons are inert. Reduced motion makes jumps instant.

Call hooks inside Provider. Each returns an accessor.

- useMessageScroller() gives scrollToStart(options?), scrollToEnd(options?)
  and scrollToMessage(id, options?). They return false if unavailable.
  Options include behavior (auto, instant or smooth), align (start by default,
  center, end or nearest) and scrollMargin in px for messages.
- useMessageScrollerScrollable() gives start and end booleans.
- useMessageScrollerVisibility() gives currentAnchorId and visibleMessageIds
  below the peek area. Assign unique message IDs.

### Port notes

Adapted from @shadcn/react 0.3.1. Named functions, accessors, as and spacerClass
fit Solid. Viewport sets overflow-anchor to none. We restore the first visible
row from its saved offset before paint so browsers without anchoring work too.
The spacer sits after the log to avoid observer feedback. Keep it in normal
flow. Smooth motion uses a cancellable 180 ms animation. Missing IDs return
false immediately so callers can retry after mount.
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
