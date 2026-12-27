import { execFileSync } from "node:child_process"
import { readFileSync, rmSync } from "node:fs"
import solid from "@solidjs/vite-plugin"
import { build } from "vite"

const pkg = JSON.parse(readFileSync("package.json"))
const entries = Object.values(pkg.exports).map((e) => e.types.slice(7, -5))
const jsx = Object.values(pkg.exports).some((e) => e.solid)
rmSync("dist", { recursive: true, force: true })
execFileSync(
  "tsc",
  [
    "--ignoreConfig",
    "--strict",
    "--skipLibCheck",
    "--target",
    "ESNext",
    "--module",
    "ESNext",
    "--moduleResolution",
    "Bundler",
    "--jsx",
    "preserve",
    "--jsxImportSource",
    "@solidjs/web",
    "--declaration",
    "--outDir",
    "dist",
    "--rootDir",
    "src",
    ...entries.map((name) => `src/${name}${jsx ? ".tsx" : ".ts"}`),
  ],
  { stdio: "inherit" },
)
if (jsx)
  await build({
    plugins: [solid()],
    build: {
      emptyOutDir: false,
      lib: {
        entry: entries.map((name) => `src/${name}.tsx`),
        formats: ["es"],
        fileName: (_, name) => `${name}.js`,
      },
      rolldownOptions: {
        external: (id) => !id.startsWith(".") && !id.startsWith("/"),
      },
    },
  })
