import { generateHydrationScript, hydrate, renderToString } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { Markdown } from "../src/index"

const source =
  'Before **bold** <img src=x> [ok](/x "a&quot;b") [x](javascript:x) &lt;img&gt;\n\n- [x] done\n\n| a | b |\n|---|---|\n| x | y |\n\n```js\n<script>alert(1)</script>\n```'
export function run() {
  if (import.meta.env.SSR)
    return (
      generateHydrationScript() +
      "<main>" +
      renderToString(() => <Markdown text={source} />) +
      "</main>"
    )
  const host = document.querySelector("main")
  if (!host) throw Error("Missing host")
  const first = host.querySelector("p")
  const [text, set] = createSignal(source)
  hydrate(() => <Markdown text={text()} />, host)
  set(`${source}\n\nAfter`)
  flush()
  return (
    first === host.querySelector("p") &&
    host.lastElementChild?.textContent === "After"
  )
}
