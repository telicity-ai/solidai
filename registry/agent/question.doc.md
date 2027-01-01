Asks when it needs a choice

```tsx
// Example data
import { Question } from "~/components/agent/question"
export default function Example() {
  return (
    <Question
      state="waiting"
      questions={[
        {
          id: "branch",
          title: "Where should this go?",
          options: [
            { value: "new", label: "A new branch" },
            { value: "main", label: "Straight to main" },
          ],
        },
      ]}
      onSubmit={() => {}}
    />
  )
}
```

## Parts

Question renders a form with a fieldset per question. Use unique question IDs and unique option values within each question.

## Props

| Name      | Type                                                           | Default  | Description                                                                                      |
| --------- | -------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| questions | `Question[]`                                                   | required | Questions from @solidai/core, in order                                                           |
| state     | `StepState`                                                    | required | Accept input while waiting                                                                       |
| answers   | `Record<string, string[]>`                                     | —        | Show saved answers by question ID                                                                |
| onSubmit  | `(answers: Record<string, string[]>) => void \| Promise<void>` | required | Receive one array per question, empty for a skipped question. Throw or reject to reopen the form |
| onSkip    | `() => void`                                                   | —        | Show Skip. Called instead of onSubmit when every question was skipped                            |
| labels    | `QuestionProps["labels"]`                                      | English  | Override state, field and navigation text                                                        |
| class     | `string`                                                       | —        | Additional classes                                                                               |

## Accessibility

Use arrow keys to explore options. For one single-choice question without free text, click, press Enter on a radio or type its letter to submit. Shortcuts work only inside the form. Use Next and Previous for longer forms. Something else labels the free text field.
