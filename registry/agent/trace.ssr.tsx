import { generateHydrationScript, hydrate, renderToString } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { Reasoning } from "./reasoning"
import { Terminal } from "./terminal"
import { Trace } from "./trace"
export function run() {
  const [text, set] = createSignal("<img>")
  const view = () => (
    <>
      <Reasoning state="running" startedAt={0} text={text()} />
      <Trace
        steps={[
          {
            id: "1",
            state: "failed",
            title: "Failed",
            kind: "tool",
            error: text(),
          },
        ]}
      />
      <Terminal command="test" output={text()} state="running" />
    </>
  )
  if (import.meta.env.SSR)
    return `${generateHydrationScript()}<main>${renderToString(view)}</main>`
  const host = document.querySelector("main")
  if (!host) throw Error("Missing host")
  const first = host.querySelector("button")
  hydrate(view, host)
  set("After")
  flush()
  return (
    !!first &&
    first === host.querySelector("button") &&
    host.querySelector("[role=log]")?.textContent === "After"
  )
}
