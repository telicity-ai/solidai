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
import { items as chatItems, guide } from "../../examples/guide.mjs"
import { project } from "../../scripts/project.mjs"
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

function quickstart(sdk, title) {
  const { pkg, ts, components } = project(homepage + "/r")
  const files = guide(sdk, pkg, ts)
  const sections = [
    [
      title,
      "From the solidai checkout with Node 24 and OPENAI_API_KEY in the server environment, run this to create a temporary app. Open the printed URL. Ask “What time?” and approve the clock read. Ask again and deny it. Request a long story and press Stop while it streams.",
      "npx -y pnpm@12.31.0 example:" + sdk,
      "sh",
    ],
    [
      "Manual setup",
      "To build the same app yourself, start the local registries from the checkout. Keep this command running. In an empty project outside the checkout, copy the printed npm line into .npmrc and replace the registry URL in components.json below with the printed component URL.",
      "npx -y pnpm@12.31.0 example:registry",
      "sh",
    ],
    ...Object.entries({
      "package.json": pkg,
      "tsconfig.json": ts,
      "components.json": components,
    }).map(([name, value]) => [
      name,
      "",
      JSON.stringify(value, null, 2),
      "json",
    ]),
    [
      "Install components",
      "Run in the empty project before copying the remaining files. Keep the CSS added by the CLI.",
      [
        "mkdir -p src",
        "echo '@import \"tailwindcss\";' > src/app.css",
        "npm install",
        "npx shadcn@4.24.1 add " +
          chatItems.map((name) => "@solidai/" + name).join(" ") +
          " -y",
      ].join("\n"),
      "sh",
    ],
    ...Object.entries(files).map(([name, code]) => [
      name,
      {
        "vite.config.ts":
          "Vite hosts POST /api/chat in development. Elsewhere, create route(model()) once and pass it each same-origin POST Request. Return its Response.",
        "model.ts":
          "The provider reads OPENAI_API_KEY on the server. Keep it out of source files and VITE_ variables.",
        "route.ts":
          "The server decides whether the clock may run. An approval sent by the browser counts only if this server asked for it, and only once. Authenticate people before you add tools that matter.",
      }[name] ?? "",
      code.trim(),
      name.split(".").at(-1),
    ]),
    [
      "Run locally",
      "With OPENAI_API_KEY exported in your terminal, start Vite and try the prompts above.",
      "npx tsc && npx vite",
      "sh",
    ],
  ]
  return sections.map(([name, ...rest], i) => [
    i ? title + " / " + name : name,
    ...rest,
  ])
}
const install = (name) => "npx shadcn@4.24.1 add @solidai/" + name
const config = JSON.stringify(
  { registries: { "@solidai": homepage + "/r/{name}.json" } },
  null,
  2,
)
const notice =
  "The @solidai npm packages are unpublished. Components with package dependencies and SDK examples need a local package registry."
const mcp = "npx shadcn@4.24.1 mcp init --client claude"
const questions = [
  ["Does solidai work with Solid 1?", "No. Use solid-js 2 and @solidjs/web 2."],
  [
    "How does it differ from shadcn/ui and AI Elements for React?",
    "Those are React components. solidai is written for Solid 2 and needs no React runtime. The same shadcn CLI copies its source into your project.",
  ],
  [
    "Which integrations can I use?",
    "Adapters map AI SDK and TanStack AI messages to steps. The AG-UI reducer turns protocol events into steps and messages. You can also supply steps from your own backend.",
  ],
  [
    "Do I install a package or copy source?",
    "The registry supplies editable components and blocks. Shared types, primitives, Markdown and SDK adapters live in separate @solidai packages that are still unpublished.",
  ],
  [
    "How can a coding agent install a component?",
    "Add @solidai to components.json, then run the command below to connect the shadcn MCP server to Claude Code. For another agent, replace claude with codex, cursor, vscode or opencode. Then ask it to add @solidai/code-block.",
  ],
]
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
    "Quick starts",
    "Clone the repository and install its dependencies. The guides below use a local registry for unpublished packages.",
    [
      "git clone https://github.com/telicity-ai/solidai.git",
      "cd solidai",
      "npx -y pnpm@12.31.0 install --frozen-lockfile",
    ].join("\n"),
    "sh",
  ],
  ...quickstart("ai-sdk", "AI SDK"),
  ...quickstart("tanstack-ai", "TanStack AI"),
  [
    "AG-UI",
    "Reduce AG-UI 1.0 events into run state, tool steps and messages. With Node 24, start the local registry from the checkout set up above and leave it running.",
    "npx -y pnpm@12.31.0 example:registry",
    "sh",
  ],
  [
    "AG-UI / Install",
    "In a separate terminal, copy the printed @solidai:registry line into your project’s .npmrc, then install the adapter. For a new project, run npm init -y first.",
    "npm install @solidai/ag-ui",
    "sh",
  ],
  [
    "AG-UI / example.mts",
    "Save this as example.mts and run node example.mts with Node 24. The sample events produce a completed run, a completed tool step and an assistant message.",
    `import { createView, type AgUiEvent } from "@solidai/ag-ui"

const events: AgUiEvent[] = [
  { type: "RUN_STARTED", threadId: "thread-1", runId: "run-1" },
  {
    type: "TOOL_CALL_START",
    toolCallId: "call-1",
    toolCallName: "readClock",
  },
  { type: "TOOL_CALL_ARGS", toolCallId: "call-1", delta: "{}" },
  { type: "TOOL_CALL_END", toolCallId: "call-1" },
  {
    type: "TOOL_CALL_RESULT",
    messageId: "tool-1",
    toolCallId: "call-1",
    content: "09:30 UTC",
  },
  {
    type: "TEXT_MESSAGE_CHUNK",
    messageId: "assistant-1",
    role: "assistant",
    delta: "It is 09:30 UTC.",
  },
  { type: "TEXT_MESSAGE_END", messageId: "assistant-1" },
  { type: "RUN_FINISHED", threadId: "thread-1", runId: "run-1" },
]

const view = createView()
for (const event of events) view.apply(event)

const { run, steps, messages } = view.snapshot()
console.log(run?.state, steps[0]?.title, steps[0]?.state)
// done readClock done
console.log(messages[0]?.text)
// It is 09:30 UTC.`,
    "ts",
  ],
  [
    "AG-UI / Connect a stream",
    "Use one view per conversation and call apply(event) as your transport receives each decoded AG-UI event. In Solid, store each snapshot in a signal, pass its steps to Trace and render its messages in your conversation. Your app owns the connection and sends RunAgentInput.",
  ],
  [
    "AG-UI / Resume after approval",
    "For a yes-or-no interrupt, use the waiting step’s request.id with view.respond(id, approved). Collect the returned entries and send them in RunAgentInput.resume after the run finishes with an interrupt and every open request has an answer. Validate the answers on the server.",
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
  ["Questions", "", mcp, "sh"],
].map(([title, text, code = "", lang = ""]) => ({
  title,
  text,
  code,
  lang,
  id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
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
function sections(doc) {
  const [usage, ...rest] = doc.split(/^## /m)
  const [lede, ...body] = usage.split("\n")
  return {
    lede,
    usage: body.join("\n").trim(),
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
  const page = sections(doc)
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
const extras = items
  .filter((item) => !entries.some((e) => e.name === item.name))
  .map(({ name, description }) => ({
    name,
    description,
    command: install(name),
  }))
writeFileSync(
  dir + "/content.json",
  JSON.stringify({ entries, extras, docs, questions, notice, homepage }),
)
