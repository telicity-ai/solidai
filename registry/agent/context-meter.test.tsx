import { render } from "@solidjs/web"
import { flush } from "solid-js"
import { expect, test } from "vitest"
import { ContextMeter } from "./context-meter"

for (const [limit, used, reading] of [
  [0, 8, "8 of 0"],
  [100, 150, "150 of 100"],
  [100, 90, "90 of 100"],
  [NaN, NaN, "0 of 0"],
  [200000, undefined, "124k of 200k"],
  [200000, 199999, "199k of 200k"],
  [1000000, 1234, "1.2k of 1M"],
] as const) {
  test(reading, () => {
    const host = document.createElement("div")
    const usage = {
      limit,
      used,
      segments: [
        { id: "a", label: "System", tokens: 124000 },
        { id: "b", label: "Other", tokens: NaN },
      ],
    }
    const dispose = render(
      () => (
        <>
          <ContextMeter usage={usage} />
          <ContextMeter compact usage={usage} />
        </>
      ),
      host,
    )
    flush()
    expect(host.textContent).toContain(reading)
    for (const el of host.querySelectorAll("[role=meter]")) {
      expect(el.getAttribute("aria-valuetext")).toContain(
        `${reading} tokens used`,
      )
      expect(el.getAttribute("aria-valuetext")).toContain("System 124k")
      expect(el.getAttribute("aria-valuetext")?.includes("Almost full")).toBe(
        !!used && !!limit && used / limit > 0.9,
      )
      expect(Number(el.getAttribute("aria-valuenow"))).toBeLessThanOrEqual(
        Number(el.getAttribute("aria-valuemax")),
      )
      expect(el.outerHTML).not.toContain("NaN")
      expect(el.hasAttribute("tabindex")).toBe(false)
    }
    dispose()
  })
}
