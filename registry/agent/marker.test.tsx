import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { expect, test } from "vitest"
import { Marker } from "./marker"

test("only the note is read in both variants", () => {
  const host = document.createElement("div")
  const [variant, set] = createSignal<"plain" | "separator">("plain")
  const dispose = render(
    () => <Marker variant={variant()}>Conversation summarized</Marker>,
    host,
  )
  try {
    flush()
    expect(host.firstElementChild?.getAttribute("data-variant")).toBe("plain")
    set("separator")
    flush()
    expect(host.firstElementChild?.getAttribute("data-variant")).toBe(
      "separator",
    )
    expect(host.textContent).toBe("Conversation summarized")
    expect(host.querySelector("hr")).toBeNull()
  } finally {
    dispose()
  }
})
