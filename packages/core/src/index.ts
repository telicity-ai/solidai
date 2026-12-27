/** Every step, run and agent is in exactly one of these six states. */
export type StepState =
  "queued" | "running" | "waiting" | "done" | "failed" | "stopped"
/** Category of work shown in a trace. */
export type StepKind =
  "reasoning" | "tool" | "terminal" | "subagent" | "approval"

/** A request for the person. It stays on the step after it is answered. */
export interface StepRequest {
  id: string
  reason?: string
  answer?: "approved" | "denied"
  /** Answered by a rule, not by the person. Never say "You approved" for these. */
  automatic?: boolean
  note?: string
}

/** One operation and its nested steps. */
export interface Step {
  id: string
  kind: StepKind
  state: StepState
  /** A sentence that says the state in words: "Read 4 files", "Running tests". */
  title: string
  detail?: string
  input?: unknown
  output?: unknown
  error?: string
  request?: StepRequest
  /** Epoch milliseconds. */
  startedAt?: number
  endedAt?: number
  steps?: Step[]
}

/** Token counts for one operation. */
export interface TokenUsage {
  input: number
  output: number
  /** Part of `input`, not in addition to it. */
  cached?: number
  /** Part of `output`, not in addition to it. */
  reasoning?: number
}

/** One run of one agent. `runs` holds the agents it started. */
export interface Run {
  id: string
  title: string
  agent?: string
  state: StepState
  detail?: string
  startedAt?: number
  endedAt?: number
  /** US dollars for this run alone, without the runs it started. */
  cost?: number
  usage?: TokenUsage
  runs?: Run[]
}

/** A timed piece of a run, for Waterfall and Lanes. */
export interface Span {
  id: string
  title: string
  state: StepState
  startedAt: number
  endedAt?: number
  /** US dollars for this span alone, without the spans inside it. */
  cost?: number
  usage?: TokenUsage
  spans?: Span[]
}

/** Context window capacity and its allocation. */
export interface ContextUsage {
  limit: number
  segments: { id: string; label: string; tokens: number }[]
}

/** One line in a file comparison. */
export interface DiffLine {
  type: "context" | "added" | "removed"
  text: string
  oldLine?: number
  newLine?: number
}
/** A group of nearby edits reviewed together. */
export interface DiffHunk {
  id: string
  header?: string
  lines: DiffLine[]
  decision?: "accepted" | "rejected"
}
/** Changes to one file, including renames. */
export interface FileChange {
  path: string
  status: "added" | "modified" | "deleted" | "renamed"
  from?: string
  added: number
  removed: number
  hunks?: DiffHunk[]
}

/** Outcome of a single test. */
export interface TestCase {
  id: string
  title: string
  state: "passed" | "failed" | "skipped" | "running"
  suite?: string
  duration?: number
  error?: string
}
/** Cases and elapsed time for a test run. */
export interface TestReport {
  cases: TestCase[]
  duration?: number
}

/** Text waiting to be sent. */
export interface QueueItem {
  id: string
  text: string
}
/** A saved point in a run. */
export interface Checkpoint {
  id: string
  title: string
  at: number
}
/** Something the agent changed outside the conversation. */
export interface LedgerEntry {
  id: string
  title: string
  at: number
  undo: "available" | "running" | "done" | "impossible"
}
/** Context transferred between agents. */
export interface Handoff {
  from: string
  to: string
  passed: { id: string; title: string }[]
  omitted: { id: string; title: string; reason?: string }[]
}

/** A cited document or web page. */
export interface Source {
  id: string
  title: string
  url?: string
  kind?: "web" | "file"
}
/** A file attached to a message. */
export interface Attachment {
  id: string
  name: string
  size?: number
  mediaType?: string
  url?: string
  state: "uploading" | "ready" | "failed"
  /** 0 to 1. */
  progress?: number
  error?: string
}
/** A selectable model. */
export interface ModelOption {
  id: string
  name: string
  hint?: string
  disabled?: boolean
}
/** A prompt with one or more possible answers. */
export interface Question {
  id: string
  title: string
  description?: string
  multiple?: boolean
  options: { value: string; label: string; description?: string }[]
  /** Lets the person type an answer that is not in the list. */
  allowOther?: boolean
}

export const isSettled = (state: StepState): boolean =>
  state === "done" || state === "failed" || state === "stopped"

/** The state a collapsed parent shows: the one that matters most to the person. */
export function summarize(states: readonly StepState[]): StepState {
  for (const state of [
    "waiting",
    "running",
    "failed",
    "queued",
    "stopped",
  ] as const)
    if (states.includes(state)) return state
  return "done"
}

/** How many requests in this run wait for the person. A run that only waits because of a child is not counted again. */
export function needsYou(run: Run): number {
  const inside = (run.runs ?? []).reduce(
    (sum, child) => sum + needsYou(child),
    0,
  )
  return inside || (run.state === "waiting" ? 1 : 0)
}

/** Runs that need the person first, then running, then queued, then the most recently settled. */
export function byAttention(a: Run, b: Run): number {
  const rank = (run: Run) =>
    needsYou(run)
      ? 0
      : { waiting: 0, running: 1, queued: 2, failed: 3, done: 3, stopped: 3 }[
          run.state
        ]
  return (
    rank(a) - rank(b) ||
    (b.endedAt ?? b.startedAt ?? 0) - (a.endedAt ?? a.startedAt ?? 0)
  )
}

/** "0s", "48s", "4m 12s", "2h 5m". Whole seconds, so a ticking value never flickers. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600),
    m = Math.floor((total % 3600) / 60),
    s = total % 60
  if (h) return m ? `${h}h ${m}m` : `${h}h`
  if (m) return s ? `${m}m ${s}s` : `${m}m`
  return `${s}s`
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})
/** "$1.84", "<$0.01". Undefined when the cost is unknown, so nobody prints $0.00 for it. */
export function formatCost(usd?: number): string | undefined {
  if (usd == null || !Number.isFinite(usd) || usd < 0) return
  return usd > 0 && usd < 0.01 ? "<$0.01" : dollars.format(usd || 0)
}

/** "812", "4.1k", "124k", "1.2M". */
export function formatTokens(n: number): string {
  const short = (value: number, unit: string) =>
    `${value < 10 ? Number(value.toFixed(1)) : Math.round(value)}${unit}`
  if (n < 1000) return String(n)
  return n < 999_500 ? short(n / 1000, "k") : short(n / 1_000_000, "M")
}
