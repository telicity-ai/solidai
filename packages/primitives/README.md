# @solidai/primitives

Unstyled Solid 2 components for scrolling chat history and building multi-step questionnaires.

The @solidai packages are unpublished. Follow the [local registry setup](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

```sh
npm install @solidai/primitives
```

Minor releases may change the API during 0.x.
The examples below are type checked and rendered in tests.

Each DOM part accepts native props, a ref and `as` (a tag or forwarding component).
Keep the same semantics and forward the ref. Each has a kebab-case `data-slot`.
The root slot drops the Root suffix.

## Message scroller

Import from `@solidai/primitives/message-scroller`. Prefix these names with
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
end. Scroll up to pause. Return to the end to resume. A shorter reply can move
the bottom up without stopping follow mode. Input pauses automatic movement
while the browser scrolls. If the viewport stays put, the previous mode resumes.
You can scroll inside a code block or move the caret in a text field.
During an automatic jump to the end, the viewport applies the first cancelable
upward pixel wheel delta itself. This keeps a pending jump from swallowing
the gesture in WebKit. Nested scroll areas get the wheel first.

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
During a resize we correct the position in ResizeObserver, keeping any user
movement since the last sample. After a correction we resume observing the
log on the next frame to avoid resize loops. With content-visibility auto,
the scroller temporarily sets nearby rows to visible (up to 40 on each side
of the first visible row). This measures them before their estimated heights
can cause a jump. It restores their inline value as they leave that window
or the viewport unmounts.

The spacer sits after the log to avoid observer feedback. Keep it in normal
flow. Smooth motion uses a cancellable 180 ms animation. Missing IDs return
false immediately so callers can retry after mount.

## Questionnaire

Import from `@solidai/primitives/questionnaire`. Prefix each name with
`Questionnaire`. Put navigation inside Root, outside the items.

| Part           | Props and defaults                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| Root           | form, item unset, defaultItem first enabled, onItemChange unset, items DOM order, shortcuts off, novalidate true |
| Progress       | div, progressbar, "Question N of M"                                                                              |
| Item           | fieldset, unique name required, disabled, invalid, multiple and required false, onStatusChange unset             |
| Title          | legend                                                                                                           |
| Description    | p, generated id                                                                                                  |
| Choices        | div                                                                                                              |
| Choice         | label, unique value required, disabled and defaultChecked false, checked and onChange unset                      |
| ChoiceInput    | input, radio or checkbox from multiple, name from Item, generated id                                             |
| ChoiceLabel    | span                                                                                                             |
| ChoiceShortcut | span, assigned key, hidden without a shortcut                                                                    |
| Input          | input, type text, value and defaultValue unset, name from Item when selected                                     |
| Error          | p, generated id, hidden until invalid, default guidance depends on required                                      |
| Previous       | button, "Previous", hidden on the first item                                                                     |
| Skip           | button, "Skip", hidden for required items                                                                        |
| Next           | button, "Next", hidden on the last item                                                                          |
| Submit         | submit button, "Submit", shown on the last item                                                                  |

Use a Title per Item. Wrap ChoiceInput and its label in Choice. Label each
free text Input. A single answer replaces the previous selection. Read multiple
answers with FormData.getAll. Call preventDefault in onSubmit to keep the page.
Reset restores defaults. No answers are sent or saved by the library.

Pass items for server-side ordering and initial progress. Each definition has
name, optional disabled, required and choices. Each choice has value and optional
disabled. Match the rendered parts. Without items, the form discovers enabled
questions on mount. Supply item and update it in onItemChange for controlled
navigation.

Next requires an answer or an explicit Skip. Skip removes the answers from
FormData. On the last question it requests submission. Submit checks all
enabled items. Use novalidate={false} to check native constraints too. The form
runs these checks itself so a hidden invalid question can open before focus
moves to the input. Next and Previous focus the new fieldset.

Set shortcuts to letters (A–Z) or numbers (1–9). Disabled choices take no key.
Shortcuts stay inside the form and ignore text editing and IME composition.
Use Up and Down for answers, Left and Right for questions outside radios,
Enter on a selected answer, or Ctrl/Command + Enter to advance or submit.
Tab uses native order.

Root and Progress expose data-current, data-total, data-first and data-last.
Root and Choices expose data-shortcuts. Item exposes data-state and data-status
(unanswered, answered or skipped), data-active, data-required, data-multiple
and data-invalid. Choice and ChoiceInput expose data-checked or data-unchecked,
data-disabled, data-invalid and data-shortcut. Input exposes data-filled or
data-empty. Navigation has data-visible or data-hidden and data-status.

This port uses native form controls and DOM order in place of React registration.
It does not warn on mismatched item definitions. Use onInput for each edit and
onChange for native changes. Empty text fields keep arrow keys for editing.
The short examples use a namespace import for the named functions.

## Examples

```tsx
import {
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerRoot,
  MessageScrollerViewport,
} from "@solidai/primitives/message-scroller"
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

import * as Q from "@solidai/primitives/questionnaire"
export function QuestionsExample(props: {
  onAnswer?: (data: FormData) => void
  controlled?: string
  change?: (s: string) => void
  mode?: "letters" | "numbers"
}) {
  return (
    <Q.QuestionnaireRoot
      shortcuts={props.mode ?? "letters"}
      item={props.controlled}
      onItemChange={props.change}
      onSubmit={(e) => {
        e.preventDefault()
        props.onAnswer?.(new FormData(e.currentTarget))
      }}
    >
      <Q.QuestionnaireProgress />
      <Q.QuestionnaireItem name="size" required>
        <Q.QuestionnaireTitle>Example size</Q.QuestionnaireTitle>
        <Q.QuestionnaireDescription>Pick one.</Q.QuestionnaireDescription>
        <Q.QuestionnaireChoices>
          <Q.QuestionnaireChoice value="small">
            <Q.QuestionnaireChoiceInput />
            <Q.QuestionnaireChoiceShortcut />
            <Q.QuestionnaireChoiceLabel>Small</Q.QuestionnaireChoiceLabel>
          </Q.QuestionnaireChoice>
          <Q.QuestionnaireChoice value="large">
            <Q.QuestionnaireChoiceInput />
            <Q.QuestionnaireChoiceShortcut />
            Large
          </Q.QuestionnaireChoice>
        </Q.QuestionnaireChoices>
        <Q.QuestionnaireError />
      </Q.QuestionnaireItem>
      <Q.QuestionnaireItem name="extras" multiple>
        <Q.QuestionnaireTitle>Example extras</Q.QuestionnaireTitle>
        <Q.QuestionnaireChoice value="box">
          <Q.QuestionnaireChoiceInput />
          Box
        </Q.QuestionnaireChoice>
        <Q.QuestionnaireChoice value="card">
          <Q.QuestionnaireChoiceInput />
          Card
        </Q.QuestionnaireChoice>
        <Q.QuestionnaireInput aria-label="Other" />
        <Q.QuestionnaireError />
      </Q.QuestionnaireItem>
      <Q.QuestionnairePrevious />
      <Q.QuestionnaireSkip />
      <Q.QuestionnaireNext />
      <Q.QuestionnaireSubmit />
    </Q.QuestionnaireRoot>
  )
}
```

## Third-party notice

Both ports use @shadcn/react 0.3.1.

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
