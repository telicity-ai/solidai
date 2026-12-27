import { createNow } from "~/registry/lib/now"

export default function Example() {
  const now = createNow(() => true)
  return (
    <time class="tabular-nums">{new Date(now()).toLocaleTimeString()}</time>
  )
}
