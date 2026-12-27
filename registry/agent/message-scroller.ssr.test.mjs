// @vitest-environment node

import { spawnSync } from "node:child_process"
import { join } from "node:path"
import { expect, test } from "vitest"

test("server HTML hydrates in Chromium without warnings", () => {
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, "message-scroller.hydrate.mjs")],
    {
      timeout: 20000,
      encoding: "utf8",
    },
  )
  expect(result.stderr).toBe("")
  expect(result.status).toBe(0)
}, 25000)
