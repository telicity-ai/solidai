import { readFileSync } from "node:fs"

export const items = [
  "message-scroller",
  "message",
  "stream-text",
  "trace",
  "tool",
  "reasoning",
  "approval",
  "prompt-input",
  "theme",
]
export function guide(sdk, pkg, ts) {
  ts.include.push("*.ts")
  ts.compilerOptions.types.push("node")
  ts.compilerOptions.allowImportingTsExtensions = true
  const dependencies = [
    "@hono/node-server@2.2.0",
    "hono@5.0.6",
    "@types/node@24",
    "@solidual/" + sdk,
    ...(sdk === "ai-sdk"
      ? ["ai@7.1.21", "@ai-sdk/openai@4.0.145", "zod@4"]
      : [
          "@tanstack/ai@1.16.0",
          "@tanstack/ai-client@1.6.0",
          "@tanstack/ai-openai@1.5.0",
        ]),
  ]
  for (const spec of dependencies) {
    const at = spec.lastIndexOf("@")
    if (at > 0) pkg.dependencies[spec.slice(0, at)] = spec.slice(at + 1)
    else pkg.dependencies[spec] = "latest"
  }
  const files = Object.fromEntries(
    [
      "View.tsx",
      "index.html",
      "vite.config.ts",
      sdk + "/model.ts",
      sdk + "/route.ts",
      sdk + "/main.tsx",
    ].map((path) => [
      path.endsWith("tsx")
        ? "src/" + path.split("/").at(-1)
        : path.split("/").at(-1),
      readFileSync(new URL(path, import.meta.url), "utf8"),
    ]),
  )
  return files
}
