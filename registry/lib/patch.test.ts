import { execFileSync } from "node:child_process"
import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test } from "vitest"
import { parsePatch } from "./patch"

test("reads real staged git changes including quoted paths and EOF markers", () => {
  const cwd = mkdtempSync(join(tmpdir(), "patch-"))
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd, encoding: "utf8" })
  const write = (name: string, data: string) =>
    writeFileSync(join(cwd, name), data)
  try {
    git("init", "-q")
    write("old", "original")
    write("deleted", "gone")
    write("edit", "-- a\n@@")
    git("add", ".")
    git(
      "-c",
      "user.email=test@example.org",
      "-c",
      "user.name=test",
      "commit",
      "-qm",
      "base",
    )
    renameSync(join(cwd, "old"), join(cwd, '한 "글"'))
    rmSync(join(cwd, "deleted"))
    write("edit", "++ b\n@@")
    write("binary", "\0a")
    write("new file", "new")
    git("add", "-A")
    const files = parsePatch(
      git("-c", "core.quotePath=true", "diff", "--cached", "-M").replaceAll(
        "\n",
        "\r\n",
      ),
    )
    expect(files).toHaveLength(5)
    expect(files).toMatchObject(
      expect.arrayContaining([
        expect.objectContaining({
          path: "binary",
          added: 0,
          removed: 0,
          status: "added",
        }),
        expect.objectContaining({
          path: '한 "글"',
          from: "old",
          status: "renamed",
        }),
        expect.objectContaining({
          path: "deleted",
          removed: 1,
          status: "deleted",
        }),
        expect.objectContaining({
          path: "new file",
          added: 1,
          status: "added",
        }),
        expect.objectContaining({ path: "edit", added: 1, removed: 1 }),
      ]),
    )
    expect(
      files
        .find((f) => f.path === "edit")
        ?.hunks?.[0]?.lines.map((l) => l.text),
    ).toEqual(["-- a", "++ b", "@@"])
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
test("ignores incomplete hunks and preserves empty ranges", () => {
  expect(parsePatch("junk")).toEqual([])
  expect(
    parsePatch("--- a/a\n+++ b/a\n@@ -0,0 +0,0 @@\n@@ -1 +1 @@\n-x")[0]?.hunks,
  ).toHaveLength(1)
})
test("malformed headers do not create phantom files or consume later hunks", () => {
  expect(parsePatch("diff --git invalid\n@@ -1 +1 @@\n-broken")).toEqual([])
  const files = parsePatch(
    "diff --git a/x b/name b/x b/name\nBinary files a/x b/name and b/x b/name differ\n--- a/실험\n+++ b/실험\n@@ -1 +1 @@\n-old\n+new\n@@ -7 +7,2 @@\n same\n+more",
  )
  expect(files).toMatchObject([
    { path: "x b/name", added: 0, removed: 0 },
    { path: "실험", added: 2, removed: 1 },
  ])
  expect(files[1]?.hunks?.map((h) => h.id)).toEqual(["0", "1"])
})
test("numbers lines and accepts context lines that lost their space", () => {
  const [file] = parsePatch(
    "--- a/a\n+++ b/a\n@@ -3,3 +3,3 @@\n one\n\n-old\n+new\n",
  )
  expect(file?.hunks?.[0]?.lines).toEqual([
    { type: "context", text: "one", oldLine: 3, newLine: 3 },
    { type: "context", text: "", oldLine: 4, newLine: 4 },
    { type: "removed", text: "old", oldLine: 5 },
    { type: "added", text: "new", newLine: 5 },
  ])
})
