import type { DiffHunk, DiffLine, FileChange } from "@solidual/core"

// Git quotes path bytes, including multi-byte UTF-8 characters, in octal.
function path(raw: string, prefix = true) {
  let name = raw.split("\t")[0] ?? ""
  if (name.startsWith('"')) {
    const bytes: number[] = []
    const escapes: Record<string, string> = {
      a: "\x07",
      b: "\b",
      t: "\t",
      n: "\n",
      v: "\v",
      f: "\f",
      r: "\r",
    }
    for (const match of name.slice(1, -1).matchAll(/\\([0-7]{3}|.)|./gu)) {
      const code = match[1]
      if (code?.length === 3) bytes.push(Number.parseInt(code, 8))
      else
        bytes.push(
          ...new TextEncoder().encode(
            code ? (escapes[code] ?? code) : match[0],
          ),
        )
    }
    name = new TextDecoder().decode(new Uint8Array(bytes))
  }
  return prefix ? name.replace(/^[ab]\//, "") : name
}

export function parsePatch(source: string): FileChange[] {
  const files: FileChange[] = []
  const rows = source.split(/\r?\n/)
  let file: FileChange | undefined
  let gitHeader = false
  function begin(name: string): FileChange {
    const next: FileChange = {
      path: name,
      status: "modified",
      added: 0,
      removed: 0,
      hunks: [],
    }
    files.push(next)
    return next
  }
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] ?? ""
    if (row.startsWith("diff --git ")) {
      const pair = row.slice(11)
      const quoted = pair.match(/^"(?:\\.|[^"\\])*" (.+)$/)
      // For a binary file there may be no ---/+++ headers. The path itself
      // can contain a space followed by "b/".
      const middle = (pair.length - 1) / 2
      const separator =
        pair[middle] === " " && pair.slice(2, middle) === pair.slice(middle + 3)
          ? middle
          : pair.indexOf(" b/")
      const name =
        quoted?.[1] ?? (separator > 0 ? pair.slice(separator + 1) : "")
      file = begin(path(name))
      gitHeader = true
    } else if (row.startsWith("--- ") && rows[i + 1]?.startsWith("+++ ")) {
      const before = path(row.slice(4))
      const after = path(rows[++i]?.slice(4) ?? "")
      const name = after === "/dev/null" ? before : after
      if (!gitHeader || !file) file = begin(name)
      gitHeader = false
      file.path = name
      if (before === "/dev/null") file.status = "added"
      if (after === "/dev/null") file.status = "deleted"
    } else if (file) {
      if (row.startsWith("Binary files ") || row === "GIT binary patch")
        gitHeader = false
      if (row.startsWith("rename from ")) {
        file.from = path(row.slice(12), false)
        file.status = "renamed"
      }
      if (row.startsWith("rename to ")) file.path = path(row.slice(10), false)
      if (row.startsWith("new file mode ")) file.status = "added"
      if (row.startsWith("deleted file mode ")) file.status = "deleted"
      const range = row.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/)
      if (!range) continue
      gitHeader = false
      let old = Number(range[2] ?? 1),
        next = Number(range[4] ?? 1)
      let before = Number(range[1]),
        after = Number(range[3])
      const hunk: DiffHunk = {
        id: String(file.hunks?.length),
        header: row,
        lines: [],
      }
      let cursor = i + 1
      while (old || next) {
        const line = rows[cursor++]
        if (line?.startsWith("\\ No newline")) continue
        // Editors and models often strip the space from an empty context line.
        if (line === undefined || !/^([-+ ]|$)/.test(line)) break
        const type =
          line[0] === "+" ? "added" : line[0] === "-" ? "removed" : "context"
        const entry: DiffLine = { type, text: line.slice(1) }
        if (type !== "added") {
          entry.oldLine = before++
          old--
        }
        if (type !== "removed") {
          entry.newLine = after++
          next--
        }
        if (old < 0 || next < 0) break
        hunk.lines.push(entry)
      }
      if (old || next) continue
      for (const line of hunk.lines)
        if (line.type !== "context") file[line.type]++
      file.hunks?.push(hunk)
      i = cursor - 1
    }
  }
  return files.filter((f) => f.path)
}
