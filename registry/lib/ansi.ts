export type Run = { text: string; color?: number; bold: boolean }
export type Line = Run[]
type Mode = "text" | "escape" | "intermediate" | "csi" | "string" | "terminator"
export interface Output {
  lines: Line[]
  tail: Line
  hidden: number
  mode: Mode
  params: string
  color?: number
  bold: boolean
  overwrite: boolean
}

/** Feed only the new suffix. Completed lines can be shared with the previous frame. */
export function parseAnsi(
  chunk: string,
  previous?: Output,
  limit = 1000,
): Output {
  let {
    mode,
    params,
    color,
    bold,
    overwrite,
  }: Pick<Output, "mode" | "params" | "color" | "bold" | "overwrite"> =
    previous ?? { mode: "text", params: "", bold: false, overwrite: false }
  let tail = previous?.tail.slice() ?? []
  const lines = previous?.lines.slice() ?? []
  let hidden = previous?.hidden ?? 0
  function write(text: string) {
    if (overwrite) {
      tail = []
      overwrite = false
    }
    const last = tail.at(-1)
    if (last && last.bold === bold && last.color === color)
      tail[tail.length - 1] = { text: last.text + text, bold, color }
    else tail.push({ text, bold, color })
  }
  function sgr() {
    if (/[^0-9;]/.test(params)) return
    const codes = params.split(";").map(Number)
    for (let i = 0; i < codes.length; i++) {
      const n = codes[i] ?? 0
      if (n === 0) {
        bold = false
        color = undefined
      } else if (n === 1) bold = true
      else if (n === 22) bold = false
      else if (n >= 30 && n <= 37) color = n - 30
      else if (n === 39) color = undefined
      else if (n === 38 || n === 48 || n === 58) i += codes[i + 1] === 2 ? 4 : 2
    }
  }
  for (let i = 0; i < chunk.length; i++) {
    const c = chunk.charAt(i)
    if (mode === "string" || mode === "terminator") {
      if (c === "\x07" || c === "\x9c" || (mode === "terminator" && c === "\\"))
        mode = "text"
      else mode = c === "\x1b" ? "terminator" : "string"
      continue
    }
    if (c === "\x1b") {
      mode = "escape"
      continue
    }
    if (c === "\x9b") {
      mode = "csi"
      params = ""
      continue
    }
    if ("\x90\x98\x9d\x9e\x9f".includes(c)) {
      mode = "string"
      continue
    }
    if (mode === "escape" || mode === "intermediate") {
      if (mode === "escape" && c === "[") {
        mode = "csi"
        params = ""
      } else if (mode === "escape" && "]PX^_".includes(c)) mode = "string"
      else mode = c >= " " && c <= "/" ? "intermediate" : "text"
      continue
    }
    if (mode === "csi") {
      if (c >= "@" && c <= "~") {
        if (c === "m") sgr()
        params = ""
        mode = "text"
      } else params = params.length >= 128 ? "?" : params + c
      continue
    }
    if (c === "\r") overwrite = true
    else if (c === "\n") {
      lines.push(tail)
      tail = []
      overwrite = false
      if (lines.length > limit * 2) {
        hidden += lines.length - limit
        lines.splice(0, lines.length - limit)
      }
    } else if (c === "\t") write(c)
    else if (c >= " " && (c < "\x7f" || c > "\x9f")) {
      const start = i
      while (i + 1 < chunk.length) {
        const n = chunk.charCodeAt(i + 1)
        if (n < 32 || (n >= 127 && n <= 159)) break
        i++
      }
      write(chunk.slice(start, i + 1))
    }
  }
  const excess = lines.length + Number(!!tail.length) - limit
  if (excess > 0) {
    hidden += excess
    lines.splice(0, excess)
  }
  return { lines, tail, hidden, mode, params, color, bold, overwrite }
}
