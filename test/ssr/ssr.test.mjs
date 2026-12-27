import { execFileSync } from "node:child_process"
import { join } from "node:path"
import { JSDOM, VirtualConsole } from "jsdom"
import { expect, test } from "vitest"

const [script, pages, bundle] = JSON.parse(
  execFileSync("node", [join(import.meta.dirname, "render.mjs")], {
    encoding: "utf8",
    maxBuffer: 2 ** 28,
  }),
)
for (const [name, html] of Object.entries(pages))
  test(`${name} hydrates without replacing nodes`, () => {
    const issues = []
    const virtualConsole = new VirtualConsole()
    for (const kind of ["error", "warn", "jsdomError"])
      virtualConsole.on(kind, (e) => issues.push(String(e?.message ?? e)))
    const { window } = new JSDOM(
      `<!doctype html>${script}<main>${html}</main>`,
      {
        runScripts: "outside-only",
        pretendToBeVisual: true,
        virtualConsole,
      },
    )
    // jsdom has no layout. Browser tests exercise real panel measurements.
    window.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    for (const s of window.document.querySelectorAll("script"))
      window.eval(s.textContent)
    const main = window.document.querySelector("main")
    const before = [...main.querySelectorAll("*")]
    window.eval(
      `${bundle};(mount.default ?? mount)(${JSON.stringify(name)},document.querySelector("main"))`,
    )
    expect(issues).toEqual([])
    expect(before.length).toBeGreaterThan(0)
    expect(before.filter((el) => !main.contains(el))).toEqual([])
    window.close()
  })
