import { expect, test } from "vitest"
import {
  byAttention,
  formatCost,
  formatDuration,
  formatTokens,
  isSettled,
  needsYou,
  type Run,
  type StepState,
  summarize,
} from "../src/index"

test("state priority and terminal states", () => {
  const states: StepState[] = [
    "waiting",
    "running",
    "failed",
    "queued",
    "stopped",
    "done",
  ]
  expect(summarize([])).toBe("done")
  for (const [i, state] of states.entries())
    expect(summarize(states.slice(i).reverse())).toBe(state)
  expect(states.filter(isSettled)).toEqual(["failed", "stopped", "done"])
})
test("count leaves once and sort by attention then recency", () => {
  const run = (state: StepState, endedAt?: number, runs?: Run[]): Run => ({
    id: state,
    title: state,
    state,
    endedAt,
    runs,
  })
  const child = run("waiting")
  const parent = run("done", 0, [run("waiting", 0, [child, child])])
  expect(needsYou(parent)).toBe(2)
  expect(needsYou(run("queued"))).toBe(0)
  const ordered = [
    parent,
    run("running"),
    run("queued"),
    run("failed", 1),
    run("done", 0),
    run("stopped", -1),
  ]
  expect([...ordered].reverse().sort(byAttention)).toEqual(ordered)
})
test("duration floors seconds", () => {
  expect(
    [-1, 0, 999, 1000, 59999, 60000, 61000, 3599999, 3600000, 3900999].map(
      formatDuration,
    ),
  ).toEqual([
    "0s",
    "0s",
    "0s",
    "1s",
    "59s",
    "1m",
    "1m 1s",
    "59m 59s",
    "1h",
    "1h 5m",
  ])
})
test("token rounding", () => {
  expect(
    [-1, 0, 999, 1000, 4100, 10000, 999499, 999500, 1000000, 1200000].map(
      formatTokens,
    ),
  ).toEqual(["-1", "0", "999", "1k", "4.1k", "10k", "999k", "1M", "1M", "1.2M"])
})
test("cost never invents a zero", () => {
  expect(
    [undefined, Number.NaN, -1, 0, 0.004, 0.01, 1.836, 1234].map(formatCost),
  ).toEqual([
    undefined,
    undefined,
    undefined,
    "$0.00",
    "<$0.01",
    "$0.01",
    "$1.84",
    "$1,234.00",
  ])
})
test("core helpers", () => {
  expect([0, 48_900, 252_000, 240_000, 7_500_000].map(formatDuration)).toEqual([
    "0s",
    "48s",
    "4m 12s",
    "4m",
    "2h 5m",
  ])
  expect([812, 4100, 124_000, 999_600, 1_240_000].map(formatTokens)).toEqual([
    "812",
    "4.1k",
    "124k",
    "1M",
    "1.2M",
  ])
  expect(summarize(["done", "running", "waiting"])).toBe("waiting")
  expect(summarize([])).toBe("done")
  expect(summarize(["done", "failed"])).toBe("failed")
  const run = (id: string, state: StepState, endedAt = 0) => ({
    id,
    title: id,
    state,
    endedAt,
  })
  expect(
    [
      run("a", "done", 1),
      run("b", "running"),
      run("c", "failed", 9),
      run("d", "waiting"),
    ]
      .sort(byAttention)
      .map((r) => r.id),
  ).toEqual(["d", "b", "c", "a"])
  const parent = {
    ...run("p", "running"),
    runs: [
      {
        ...run("q", "waiting"),
        runs: [run("r", "waiting"), run("s", "waiting")],
      },
    ],
  }
  expect(needsYou(parent)).toBe(2)
  expect([run("z", "running", 99), parent].sort(byAttention)[0]?.id).toBe("p")
})
