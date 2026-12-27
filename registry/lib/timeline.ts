import { formatDuration, type Span, type StepState } from "@solidual/core"

type Interval = { start: number; end: number }
const elapsed = (a: number, b: number) => Math.min(Number.MAX_VALUE, b - a)

/** Still taking time. A settled span without an end has an unknown one, so it must not grow. */
export const live = (span: Span) =>
  span.endedAt === undefined &&
  (span.state === "running" || span.state === "waiting")

export function interval(span: Span, now?: number): Interval {
  const start = Number.isFinite(span.startedAt) ? span.startedAt : 0
  const end = live(span) ? now : span.endedAt
  return {
    start,
    end:
      end !== undefined && Number.isFinite(end) ? Math.max(start, end) : start,
  }
}

export function axis(spans: readonly Span[], now?: number): Interval {
  let start = Infinity,
    end = -Infinity
  for (const span of spans) {
    const t = interval(span, now)
    start = Math.min(start, t.start)
    end = Math.max(end, t.end)
  }
  return spans.length ? { start, end } : { start: 0, end: 0 }
}

export const duration = (t: Interval) => elapsed(t.start, t.end)

/** Undefined while the length is unknown, instead of a made-up "0s". */
export function durationText(span: Span, now?: number): string | undefined {
  const end = live(span) ? now : span.endedAt
  if (end === undefined || !Number.isFinite(end - span.startedAt)) return
  return formatDuration(duration(interval(span, now)))
}

export function position(t: Interval, scale: Interval) {
  // Subtract before dividing to preserve millisecond offsets from epoch times.
  const divisor = Number.isFinite(scale.end - scale.start) ? 1 : 2
  const origin = scale.start / divisor
  const range = scale.end / divisor - origin
  const at = (time: number) =>
    range ? Math.max(0, Math.min(1, (time / divisor - origin) / range)) : 0
  const left = at(t.start)
  return { left, width: Math.max(0, at(t.end) - left) }
}

export function barStyle(t: Interval, scale: Interval) {
  const bar = position(t, scale)
  return {
    left: `min(${bar.left * 100}%, calc(100% - 2px))`,
    width: `max(2px, ${bar.width * 100}%)`,
  }
}

export function barClass(state: StepState) {
  return {
    running: "bg-foreground",
    waiting: "bg-waiting",
    failed: "bg-failure",
    done: "bg-fill-strong",
    queued: "bg-fill-strong",
    stopped: "bg-fill-strong",
  }[state]
}

export function pack(
  spans: readonly Span[],
  scale: Interval,
  now?: number,
  pixels?: number,
) {
  const min = pixels ? Math.min(1, 2 / pixels) : 0
  const rowsTaken: { start: number; end: number }[] = []
  const bars = spans
    .map((span) => ({ span, time: interval(span, now) }))
    .sort((a, b) => a.time.start - b.time.start)
    .map(({ span, time }) => {
      const bar = position(time, scale)
      const left = Math.min(bar.left, 1 - min)
      // A bar that only touches the last one through its minimum width stays on
      // the row while both can be seen, so new work does not make the lane jump.
      let row = rowsTaken.findIndex(
        (last) =>
          last.end <= left || (last.end <= left + min && last.start < left),
      )
      if (row < 0) row = rowsTaken.length
      rowsTaken[row] = { start: left, end: left + Math.max(min, bar.width) }
      return { span, time, row }
    })
  return { bars, rows: Math.max(1, rowsTaken.length) }
}

export function ownTime(span: Span, now?: number) {
  const parent = interval(span, now)
  const children =
    span.spans
      ?.map((s) => interval(s, now))
      .sort((a, b) => a.start - b.start) ?? []
  let cursor = parent.start,
    own = 0
  for (const child of children) {
    if (child.start >= parent.end) break
    if (child.start > cursor) own += elapsed(cursor, child.start)
    cursor = Math.max(cursor, child.end)
  }
  return Math.min(
    Number.MAX_VALUE,
    own + Math.max(0, elapsed(cursor, parent.end)),
  )
}

// Pass the flattened list, including hidden rows.
export function slowest(spans: readonly Span[], now?: number) {
  if (spans.length < 2) return
  let best: Span | undefined,
    max = 0
  for (const span of spans) {
    const time = ownTime(span, now)
    if (
      time > max ||
      (best && time === max && interval(span).start < interval(best).start)
    ) {
      best = span
      max = time
    }
  }
  return best
}
