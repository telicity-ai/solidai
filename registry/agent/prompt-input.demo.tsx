import { createSignal, Show } from "solid-js"
import { PromptInput } from "~/registry/agent/prompt-input"
export default function Example() {
  const [queue, setQueue] = createSignal<string[]>([])
  return (
    <div class="space-y-2">
      <Show when={queue().length}>
        <p role="status" class="text-sm">
          {queue().length} queued
        </p>
      </Show>
      <PromptInput
        onSubmit={(text) => {
          setQueue((items) => [...items, text])
        }}
      />
    </div>
  )
}
