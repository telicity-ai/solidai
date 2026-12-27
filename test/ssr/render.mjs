// Prints [hydration script, { demo: html }, browser bundle]. Runs outside vitest because Vite cannot build under jsdom.
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { join } from "node:path"
import solid from "@solidjs/vite-plugin"
import { generateHydrationScript } from "@solidjs/web"
import { build } from "vite"

const dir = mkdtempSync(join(import.meta.dirname, ".build-"))
const entry = join(import.meta.dirname, "entry.js")
try {
  for (const ssr of [true, false]) {
    const code = ssr
      ? `import {names,view} from "./view";import {renderToString} from "@solidjs/web";export default () => Object.fromEntries(names.map((n) => [n, renderToString(view(n))]))`
      : `import {view} from "./view";import {hydrate} from "@solidjs/web";export default (n, el) => hydrate(view(n), el)`
    await build({
      configFile: false,
      logLevel: "error",
      resolve: { alias: { "~": join(import.meta.dirname, "../..") } },
      plugins: [
        solid({ ssr: true, dev: true }),
        {
          name: "entry",
          resolveId: (id) => (id === entry ? id : null),
          load: (id) => (id === entry ? code : null),
        },
      ],
      build: {
        ssr,
        minify: false,
        outDir: dir,
        emptyOutDir: false,
        rolldownOptions: {
          output: {
            codeSplitting: false,
            entryFileNames: ssr ? "server.mjs" : "client.js",
          },
        },
        lib: {
          entry,
          name: "mount",
          formats: [ssr ? "es" : "iife"],
          fileName: () => (ssr ? "server.mjs" : "client.js"),
        },
      },
    })
  }
  const { default: render } = await import(join(dir, "server.mjs"))
  process.stdout.write(
    JSON.stringify([
      generateHydrationScript(),
      render(),
      readFileSync(join(dir, "client.js"), "utf8"),
    ]),
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
