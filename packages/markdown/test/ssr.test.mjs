// @vitest-environment node

import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "vitest"

test("server HTML hydrates in Chromium without warnings", () => {
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, "hydrate.mjs")],
    {
      timeout: 20000,
      encoding: "utf8",
    },
  )
  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
}, 25000)

test("the README example type-checks against the built package", () => {
  const dir = import.meta.dirname
  const example = readFileSync(join(dir, "../README.md"), "utf8")
    .split("```tsx\n")[1]
    .split("```")[0]
  const temp = mkdtempSync(join(dir, ".example-"))
  try {
    const file = join(temp, "answer.tsx")
    writeFileSync(file, example)
    execFileSync(
      "tsc",
      [
        "--ignoreConfig",
        "--strict",
        "--skipLibCheck",
        "--noEmit",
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
        file,
      ],
      { timeout: 10000, stdio: "inherit" },
    )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
