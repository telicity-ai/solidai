import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { parseSync } from "oxc-parser"
import { check, registry } from "../../scripts/registry.mjs"

const { items, homepage } = registry()
check(items)
const read = (path) => readFileSync(path, "utf8")
const dir = "apps/www/generated"
mkdirSync(dir, { recursive: true })
const out = "apps/www/public/r"
rmSync(out, { recursive: true, force: true })
writeFileSync(dir + "/registry.json", JSON.stringify(registry()))
execFileSync("shadcn", ["build", dir + "/registry.json", "-o", out], {
  env: { ...process.env, DISABLE_TELEMETRY: "1" },
  stdio: "inherit",
})

function example(pkg) {
  const source = read("packages/" + pkg + "/README.md")
    .split(/\x60{3}tsx?\n/)[1]
    .split("```")[0]
  writeFileSync(dir + "/" + pkg + ".tsx", source)
  return source.trim()
}
const install = (name) => "npx shadcn@4.24.1 add @solidual/" + name
const config = JSON.stringify(
  { registries: { "@solidual": homepage + "/r/{name}.json" } },
  null,
  2,
)
const notice =
  "The @solidual npm packages are unpublished. Components with package dependencies and SDK examples need a local package registry."
const docs = [
  [
    "Add the registry",
    "Merge this entry into components.json. Keep your existing aliases and Tailwind CSS path.",
    config,
    "json",
  ],
  [
    "Add a component",
    "Run this in your Solid 2 project. The CLI copies the source and its dependencies. " +
      notice,
    install("code-block"),
    "sh",
  ],
  [
    "Theme",
    "Semantic tokens install automatically. To replace the base colors too, add the optional theme. Toggle the dark class on the root element.",
    install("theme"),
    "sh",
  ],
  [
    "AI SDK",
    'Install ai and @solidual/ai-sdk. Call useConversation inside a component. Read chat.messages in JSX and call chat.sendMessage({ text: "Hello" }) on submit.',
    example("ai-sdk"),
    "ts",
  ],
  [
    "TanStack AI",
    "Install @tanstack/ai-client and @solidual/tanstack-ai. Remount when the thread changes. Both adapters take the current chat.status() in the options for toSteps.",
    example("tanstack-ai"),
    "tsx",
  ],
  [
    "Six states",
    "queued — Ready to start. running — Work in progress. waiting — Your turn to answer. done — Finished. failed — An error occurred. stopped — Work was interrupted.",
  ],
  [
    "Approvals",
    "Call chat.respond(step.request.id, approved) for each request. The server must verify permission and the pending request before running any tool. Never trust a client decision alone. Return tool output or denial for AI SDK. Forward resume and parentRunId for TanStack AI.",
  ],
  [
    "Solid 2",
    "Read props in JSX to keep them reactive. Use Show for conditional content. Signal writes become visible after a flush. Keep synchronous SDK state in plain fields. Start subscriptions in onSettled and return a cleanup function.",
  ],
].map(([title, text, code = "", lang = ""]) => ({
  title,
  text,
  code,
  lang,
  id: title.toLowerCase().replaceAll(" ", "-"),
}))
// Keep part names and props in sync with the exported component signatures.
function signatures({ path, code }) {
  if (!path.endsWith(".tsx")) return []
  const nodes = parseSync(path, code).program.body
  const declarations = nodes.map((node) => node.declaration ?? node)
  const source = (node) => code.slice(node.start, node.end).replace(/\s+/g, " ")
  const aliases = new Map(
    declarations
      .filter((d) => d.type === "TSTypeAliasDeclaration")
      .map((d) => [d.id.name, d.typeAnnotation]),
  )
  return declarations.flatMap((d, i) => {
    if (nodes[i].type !== "ExportNamedDeclaration") return []
    if (d.type !== "FunctionDeclaration" || !d.id || !/^[A-Z]/.test(d.id.name))
      return []
    const type = d.params[0]?.typeAnnotation?.typeAnnotation
    if (!type) return []
    return [
      {
        part: d.id.name,
        props: source(aliases.get(type.typeName?.name) ?? type),
      },
    ]
  })
}
// "## " sections become page headings, so the outline stays in order.
function sections(doc, description) {
  const [usage, ...rest] = doc.split(/^## /m)
  return {
    usage: usage.replace(description, "").trim(),
    sections: rest.map((part) => {
      const [title, ...body] = part.split("\n")
      return { title: title.trim(), body: body.join("\n").trim() }
    }),
  }
}
const files = readdirSync("registry", { recursive: true })
const entries = items.flatMap((item) => {
  const meta = files.find((p) => p.endsWith("/" + item.name + ".meta.json"))
  if (!meta) throw Error(item.name)
  const base = "registry/" + meta.slice(0, -10)
  if (!existsSync(base + ".demo.tsx") && !existsSync(base + ".doc.md"))
    return []
  const group = meta.split("/")[0]
  const section = item.type === "registry:block" ? "blocks" : "components"
  const doc = read(base + ".doc.md")
  const page = sections(doc, item.description)
  const sources = item.files.map(({ path }) => ({ path, code: read(path) }))
  return [
    {
      name: item.name,
      title: item.name.replace(
        /(^|-)(\w)/g,
        (_, prefix, c) => (prefix ? " " : "") + c.toUpperCase(),
      ),
      group,
      section,
      path: "/" + section + "/" + item.name,
      description: item.description,
      command: install(item.name),
      doc,
      ...page,
      // Show the paths a user project gets after installation.
      demo: read(base + ".demo.tsx")
        .replaceAll("~/registry/lib/", "~/lib/")
        .replaceAll("~/registry/", "~/components/"),
      file: base + ".demo.tsx",
      sources,
      // A written props table reads better than the raw signatures.
      parts: page.sections.some((part) => part.title === "Props")
        ? []
        : sources.flatMap(signatures),
    },
  ]
})
entries.sort((a, b) => Number(a.group === "lib") - Number(b.group === "lib"))
writeFileSync(
  dir + "/content.json",
  JSON.stringify({ entries, docs, notice, homepage }),
)
