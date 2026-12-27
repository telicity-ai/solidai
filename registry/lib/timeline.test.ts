import type { Span } from "@solidual/core"
import { expect, test } from "vitest"
import {
  axis,
  durationText,
  interval,
  ownTime,
  pack,
  position,
  slowest,
} from "./timeline"

const s = (startedAt: number, endedAt?: number, spans?: Span[]): Span => ({
  startedAt,
  endedAt,
  spans,
  id: "s",
  title: "Test",
  state: "running",
})
test("instants, invalid clocks and live edges", () => {
  expect(axis([])).toEqual({ start: 0, end: 0 })
  for (const end of [undefined, 0, 1, NaN, Infinity])
    expect(interval(s(1, end))).toEqual({ start: 1, end: 1 })
  expect(interval(s(NaN, Infinity))).toEqual(axis([]))
  expect(interval(s(1), 3).end).toBe(3)
  const epoch = 1730000000000
  expect(
    position(interval(s(epoch + 1, epoch + 2)), axis([s(epoch, epoch + 4)])),
  ).toEqual({ left: 0.25, width: 0.25 })
  expect(
    pack([s(1, 1), s(1, 1), s(0, 1)], { start: 0, end: 1 }, undefined, 200)
      .rows,
  ).toBe(2)
})
test("work that starts as the last one ends stays on its row", () => {
  const scale = { start: 0, end: 100 }
  expect(pack([s(0, 100), s(100, 100)], scale, undefined, 200).rows).toBe(1)
  expect(pack([s(0, 100), s(90, 100)], scale, undefined, 200).rows).toBe(2)
})
test("own time excludes the clipped union, ties go to earliest start", () => {
  const a = s(0, 20, [
    s(-5, 2),
    s(5, 12, [s(6, 9)]),
    s(7, 14),
    s(17, 22),
    s(25, 29),
  ])
  expect(ownTime(a)).toBe(6)
  expect(slowest([a])).toBeUndefined()
  expect(slowest([s(0), s(1)])).toBeUndefined()
  const b = s(2)
  expect(slowest([b, a], 8)).toBe(a)
  expect(slowest([a, b], 9)).toBe(b)
})
test("random intervals stay on the axis", () => {
  for (let i = 0; i < 1000; i++) {
    const random = () => (Math.random() - 0.5) * Number.MAX_VALUE * 1.9
    const spans = Array.from({ length: 8 }, () => s(random(), random()))
    const scale = axis(spans)
    for (const span of spans) {
      const { left, width } = position(interval(span), scale)
      expect(left >= 0 && width >= 0 && left + width <= 1).toBe(true)
    }
  }
})
test("a settled span without an end stays put and has no length", () => {
  const known = s(1000, 3000)
  const lost: Span = { ...s(1000), state: "failed" }
  expect(interval(lost, 9000)).toEqual({ start: 1000, end: 1000 })
  expect([known, lost, s(1000)].map((x) => durationText(x))).toEqual([
    "2s",
    undefined,
    undefined,
  ])
  expect(durationText(s(1000), 9000)).toBe("8s")
})
