import { Question } from "~/registry/agent/question"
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
