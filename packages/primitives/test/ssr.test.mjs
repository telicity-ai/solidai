import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "vitest"

test("SSR and hydration keep both DOM trees without warnings", () => {
  const result = spawnSync(process.execPath, ["ssr.mjs"], {
    cwd: import.meta.dirname,
    env: { ...process.env, NODE_ENV: "development" },
    encoding: "utf8",
    timeout: 12000,
  })
  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
}, 15000)

test("README matches the compiled examples with package imports", () => {
  const read = (file) =>
    readFileSync(join(import.meta.dirname, "..", file), "utf8")
  expect(read("README.md")).toContain(
    read("test/examples.tsx").replaceAll(
      'from "../src/',
      'from "@solidual/primitives/',
    ),
  )
})
