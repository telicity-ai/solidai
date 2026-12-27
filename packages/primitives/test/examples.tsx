import {
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerRoot,
  MessageScrollerViewport,
} from "../src/message-scroller"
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

import * as Q from "../src/questionnaire"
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
