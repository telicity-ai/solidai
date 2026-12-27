import { onSettled } from "solid-js"
import { stickToBottom } from "~/registry/lib/stick-to-bottom"
export default function Example() {
  let view!: HTMLDivElement
  onSettled(() => stickToBottom(view))
  return (
    <div ref={view} class="max-h-48 overflow-auto">
      <div>Example output</div>
    </div>
  )
}
