import { render } from "@solidjs/web"
import { expect, test } from "vitest"
import { cn } from "~/registry/lib/cn"

test("Chromium에서 레이아웃을 잰다", () => {
  const host = document.body.appendChild(document.createElement("div"))
  const dispose = render(
    () => <div class={cn("sample")} style="width: 42px" />,
    host,
  )
  try {
    expect(host.querySelector(".sample")?.getBoundingClientRect().width).toBe(
      42,
    )
  } finally {
    dispose()
    host.remove()
  }
})
