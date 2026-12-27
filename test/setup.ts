import { afterEach, beforeEach, expect, vi } from "vitest"

const received: string[] = []
const expected: RegExp[] = []
export function expectWarning(pattern: RegExp) {
  expected.push(pattern)
}
beforeEach(() => {
  for (const key of ["warn", "error"] as const)
    vi.spyOn(console, key).mockImplementation((...args) => {
      received.push(args.join(" "))
    })
})
afterEach(() => {
  vi.restoreAllMocks()
  expect(received.splice(0)).toEqual(
    expected.splice(0).map((pattern) => expect.stringMatching(pattern)),
  )
})
