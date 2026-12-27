import { render } from "@solidjs/web"
import type { Element } from "solid-js"

const demos = import.meta.glob<() => Element>("./registry/**/*.demo.tsx", {
  eager: true,
  import: "default",
})
render(
  () => (
    <>
      <h1>Examples</h1>
      {Object.entries(demos).map(([path, Demo]) => (
        <section>
          <h2>{path.slice(11, -9)}</h2>
          <Demo />
        </section>
      ))}
    </>
  ),
  document.querySelector("main") as HTMLElement,
)
