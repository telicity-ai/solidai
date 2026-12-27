import { execFileSync } from "node:child_process"
import { join } from "node:path"
import { expect, test } from "vitest"

test("SSR and hydration preserve the initial message", () => {
  const [bootstrap, html, code] = JSON.parse(
    execFileSync(process.execPath, [join(import.meta.dirname, "render.mjs")], {
      encoding: "utf8",
      timeout: 15000,
      maxBuffer: 5000000,
    }),
  )
  expect(html).toContain("Initial text")
  document.body.insertAdjacentHTML("afterbegin", html)
  const template = document.createElement("template")
  template.insertAdjacentHTML("afterbegin", bootstrap)
  for (const script of template.querySelectorAll("script"))
    Function(script.textContent)()
  const p = document.querySelector("p")
  const dispose = Function(code + ";return mount()")()
  expect(document.querySelector("p")).toBe(p)
  expect(document.body.textContent).toBe("Initial text")
  dispose()
}, 20000)
