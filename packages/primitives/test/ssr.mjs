import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import solid from "@solidjs/vite-plugin"
import { JSDOM } from "jsdom"
import { build } from "vite"

const dir = mkdtempSync(join(import.meta.dirname, "build-"))
async function bundle(ssr) {
  const name = ssr ? "server" : "client"
  await build({
    configFile: false,
    plugins: [solid({ ssr: true })],
    mode: "development",
    logLevel: "error",
    build: {
      ssr,
      rolldownOptions: { output: { entryFileNames: `${name}.mjs` } },
      outDir: dir,
      emptyOutDir: false,
      minify: false,
      lib: {
        entry: join(import.meta.dirname, "app.tsx"),
        formats: ["es"],
        fileName: () => `${name}.mjs`,
      },
    },
  })
  return import(join(dir, `${name}.mjs`))
}
try {
  const server = await bundle(true)
  const html = server.html()
  assert.match(html, /data-pending-scroll/)
  assert.match(html, /Example size/)
  const { window } = new JSDOM(`<main>${html}</main>`, {
    pretendToBeVisual: true,
    runScripts: "dangerously",
  })
  for (const key of [
    "_$HY",
    "window",
    "document",
    "Node",
    "Element",
    "HTMLElement",
    "HTMLInputElement",
    "MutationObserver",
    "AbortController",
    "requestAnimationFrame",
    "cancelAnimationFrame",
  ])
    globalThis[key] = window[key]
  const host = document.querySelector("main")
  const form = host.querySelector("form"),
    log = host.querySelector('[role="log"]')
  const client = await bundle(false)
  const dispose = client.mount(host)
  await new Promise(requestAnimationFrame)
  assert.equal(host.querySelector("form"), form)
  assert.equal(host.querySelector('[role="log"]'), log)
  assert.equal(form.querySelector("fieldset").hidden, false)
  dispose()
  window.close()
} finally {
  rmSync(dir, { recursive: true, force: true })
}
