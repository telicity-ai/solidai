import { mkdtempSync, rmSync } from "node:fs"
import { join } from "node:path"
import solid from "@solidjs/vite-plugin"
import { generateHydrationScript } from "@solidjs/web"
import { build } from "vite"

const dir = mkdtempSync(join(import.meta.dirname, ".build-"))
try {
  for (const ssr of [true, false]) {
    const method = ssr ? "renderToString" : "hydrate"
    const entry = join(import.meta.dirname, "entry.js")
    await build({
      configFile: false,
      logLevel: "error",
      plugins: [
        solid({ ssr: true }),
        {
          name: "entry",
          resolveId: (id) => (id === entry ? id : null),
          load: (id) =>
            id === entry
              ? `import {View} from "./view";import {${method}} from "@solidjs/web";export default () => ${method}(View${ssr ? "" : ",document.body"})`
              : null,
        },
      ],
      build: {
        rolldownOptions: { output: { entryFileNames: method + ".js" } },
        ssr,
        outDir: dir,
        emptyOutDir: false,
        lib: {
          entry,
          formats: [ssr ? "es" : "iife"],
          name: "mount",
          fileName: () => method + ".js",
        },
      },
    })
  }
  const { default: render } = await import(join(dir, "renderToString.js"))
  const { readFileSync } = await import("node:fs")
  console.log(
    JSON.stringify([
      generateHydrationScript(),
      render(),
      readFileSync(join(dir, "hydrate.js"), "utf8"),
    ]),
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
