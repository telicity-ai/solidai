import { expect, test } from "vitest"
import { parseAnsi } from "./ansi"

test("resumes controls at every boundary and strips OSC and unknown sequences", () => {
  const source =
    "\x1b]8;;https://example.com\x1b\\label\x1b]8;;\x07\x1b[?25l\x1b[1;31mred\x1b[0m\x00\r\n10%\r50%\r100%"
  const result = parseAnsi(source)
  expect(result.lines).toEqual([
    [
      { text: "label", bold: false },
      { text: "red", color: 1, bold: true },
    ],
  ])
  expect(result.tail).toEqual([{ text: "100%", bold: false }])
  for (let i = 0; i < source.length; i++)
    expect(parseAnsi(source.slice(i), parseAnsi(source.slice(0, i)))).toEqual(
      result,
    )
})
test("bounds history, shares completed lines and appends to long runs", () => {
  const old = parseAnsi("line\n".repeat(100000))
  const next = parseAnsi("x".repeat(1e6), old)
  expect(next.lines[0]).toBe(old.lines[1])
  expect(old.hidden).toBe(99000)
  expect(next.hidden).toBe(99001)
  expect(parseAnsi("!", next).tail[0]?.text.length).toBe(1000001)
  expect(next.tail[0]?.text.length).toBe(1000000)
})
