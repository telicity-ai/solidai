import { createSignal } from "solid-js"
import { Suggestion } from "~/registry/agent/suggestion"
export default function Example() {
  const [choice, set] = createSignal("")
  return (
    <>
      <Suggestion
        suggestions={["Review changes", "Run tests"]}
        onSelect={(text) => {
          set(text)
        }}
      />
      <output>{choice()}</output>
    </>
  )
}
