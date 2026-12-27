import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import solid from "@solidjs/vite-plugin"
import tailwind from "@tailwindcss/vite"
import { chromium } from "playwright"
import { build } from "vite"

const dir = mkdtempSync(join(import.meta.dirname, ".ssr-"))
try {
  for (const ssr of [true, false]) {
    await build({
      configFile: false,
      resolve: { alias: { "~": join(import.meta.dirname, "../..") } },
      ssr: { noExternal: [/@solidual/, /@kobalte/] },
      plugins: [tailwind(), solid({ ssr: true, dev: true })],
      logLevel: "error",
      build: {
        rolldownOptions: {
          output: { entryFileNames: ssr ? "server.mjs" : "client.js" },
        },
        ssr,
        minify: false,
        emptyOutDir: false,
        outDir: dir,
        lib: {
          cssFileName: "conversation",
          entry: join(import.meta.dirname, "message-scroller.ssr.tsx"),
          name: "fixture",
          formats: [ssr ? "es" : "iife"],
          fileName: () => (ssr ? "server.mjs" : "client.js"),
        },
      },
    })
  }
  const { run } = await import(join(dir, "server.mjs"))
  const html = run()
  assert.match(html, /_hk=/)
  const browser = await chromium.launch({ channel: "chromium" })
  try {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    })
    const issues = []
    page.on("pageerror", (e) => issues.push(e.message))
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) issues.push(m.text())
    })
    await page.setContent(html)
    await page.addStyleTag({ path: join(dir, "conversation.css") })
    assert.equal(await page.locator("main img,main script").count(), 0)
    assert.equal(await page.locator("main a").count(), 1)
    await page.addScriptTag({ path: join(dir, "client.js") })
    const hydrated = await page.evaluate(() => window.fixture.run())
    assert.deepEqual(issues, [])
    assert.equal(hydrated, true)
    const actions = page.locator("[data-slot=message-actions]")
    assert.deepEqual(
      await actions.evaluate((el) => [
        getComputedStyle(el).opacity,
        getComputedStyle(el).transitionDuration,
      ]),
      ["1", "0s"],
    )
  } finally {
    await browser.close()
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
