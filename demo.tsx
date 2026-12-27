import "./demo.css"
import { render } from "@solidjs/web"
import type { Element } from "solid-js"
import { Checkbox } from "~/registry/ui/checkbox"

const demos = import.meta.glob<() => Element>("./registry/**/*.demo.tsx", {
  eager: true,
  import: "default",
})
render(
  () => (
    <div class="min-h-screen bg-background text-foreground">
      <div class="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        <header class="mb-8 flex flex-wrap items-center justify-between gap-5">
          <h1 class="text-4xl font-semibold tracking-[-.035em]">Examples</h1>
          <div class="flex gap-5">
            <Checkbox
              onChange={(v) =>
                document.documentElement.classList.toggle("dark", v)
              }
            >
              Dark
            </Checkbox>
            <Checkbox
              onChange={(v) =>
                document.documentElement.classList.toggle("neutral", v)
              }
            >
              Without theme
            </Checkbox>
          </div>
        </header>
        <div class="grid gap-5 rounded-frame bg-wall p-5 min-[681px]:grid-cols-2 min-[1021px]:grid-cols-3">
          {Object.entries(demos).map(([path, Demo]) => (
            <section class="grid min-w-0 content-start gap-4 rounded-card bg-card p-4 text-card-foreground shadow-card">
              <h2 class="font-semibold tracking-[-.01em]">
                {path
                  .split("/")
                  .at(-1)
                  ?.split(".")[0]
                  ?.replaceAll("-", " ")
                  .replace(/^./, (c) => c.toUpperCase())}
              </h2>
              <div class="min-w-0">
                <Demo />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  ),
  document.querySelector("main") as HTMLElement,
)
