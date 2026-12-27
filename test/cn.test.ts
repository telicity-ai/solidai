import { createEffect, flush } from "solid-js"
import { expect, test } from "vitest"
import { cn } from "~/registry/lib/cn"
import { expectWarning } from "./setup"

test("사용자 반지름이 이긴다", () => {
  expect(cn("rounded-card", "rounded-none")).toBe("rounded-none")
})
test("한 번만 경고를 허용한다", () => {
  expectWarning(/NO_OWNER_EFFECT/)
  createEffect(
    () => 1,
    () => {},
  )
  flush()
})
