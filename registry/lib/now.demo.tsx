import { createNow } from "~/registry/lib/now"

export default function Example() {
  const now = createNow(() => true)
  const text = () => {
    const time = now()
    return time === undefined ? "–" : new Date(time).toLocaleTimeString()
  }
  return <time class="tabular-nums">{text()}</time>
}
