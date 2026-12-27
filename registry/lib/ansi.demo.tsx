import { parseAnsi } from "~/registry/lib/ansi"
export default function Example() {
  return (
    <pre>
      {parseAnsi("Example")
        .tail.map((run) => run.text)
        .join("")}
    </pre>
  )
}
