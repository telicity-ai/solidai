import { createSignal } from "solid-js"
import { PromptInputAttach } from "~/registry/agent/prompt-input-attach"
export default function Example() {
  const [names, set] = createSignal("")
  return (
    <form class="flex flex-wrap items-center gap-2">
      <PromptInputAttach
        onFiles={(files) => {
          set(files.map((f) => f.name).join(", "))
        }}
      />
      <textarea
        aria-label="Example prompt"
        placeholder="Paste a file"
        class="min-w-0 flex-1"
      />
      <output class="wrap-anywhere">{names()}</output>
    </form>
  )
}
