import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { handleRequest } from "./dist/server/server.js"
import { head } from "./seo.mjs"

const { entries, extras, docs, questions, homepage, notice } = JSON.parse(
  readFileSync("generated/content.json"),
)
const root = "dist/client"
const theme = readFileSync("src/theme.js", "utf8")
copyFileSync("../../assets/icon.svg", root + "/assets/icon.svg")
const fence = (text, lang = "tsx") =>
  "```" + lang + "\n" + text.trim() + "\n```"
const list = (section) =>
  entries
    .filter((e) => e.section === section)
    .map((e) => `- [${e.title}](${homepage}${e.path}.md): ${e.description}`)
    .join("\n")
const guide = docs
  .map((d) =>
    [
      "## " + d.title,
      d.text,
      ...(d.id === "questions"
        ? questions.map(([q, a]) => "### " + q + "\n\n" + a)
        : []),
      d.code && fence(d.code, d.lang),
    ]
      .filter(Boolean)
      .join("\n\n"),
  )
  .join("\n\n")
const intro =
  "Build agent interfaces in Solid 2 with editable chat, tool call and approval components from the solidai shadcn registry."
const setup =
  "Configure the solidai registry, add components to a Solid 2 project and connect AI SDK, TanStack AI or AG-UI."
const pages = [
  [
    "/",
    "solidai · Agent UI components for Solid 2",
    intro,
    [notice, list("components"), list("blocks")].join("\n\n"),
  ],
  ["/docs", "Installation and SDK guides for Solid 2 · solidai", setup, guide],
  [
    "/components",
    "Agent UI components and utilities for Solid 2 · solidai",
    "Browse Solid 2 previews, installation commands and usage examples for chat, agent activity, controls and utilities.",
    list("components"),
  ],
  [
    "/blocks",
    "Agent UI blocks for Solid 2 · solidai",
    "Explore complete Solid 2 screens for agent workspaces, pending approvals, multi-agent tasks and run inspection.",
    list("blocks"),
  ],
  ...entries.map((e) => {
    const kind =
      e.section === "blocks"
        ? "block"
        : e.group === "lib"
          ? "utility"
          : "component"
    const body = [
      notice,
      fence(e.command, "sh"),
      fence(e.demo),
      e.doc,
      ...e.parts.map((row) => row.part + " — `" + row.props + "`"),
    ].join("\n\n")
    return [
      e.path,
      e.title + " " + kind + " for Solid 2 · solidai",
      e.description,
      body,
      e,
    ]
  }),
  [
    "/404",
    "Page not found · solidai",
    "This page could not be found. Return to solidai to browse agent UI components and installation guides for Solid 2.",
    "Return to [solidai](" + homepage + "/).",
  ],
]
const command = (id) => docs.find((d) => d.id === id).code
const urls = []
const full = []
for (const [path, title, description, body, entry] of pages) {
  const response = await handleRequest(new Request(homepage + path))
  const html = await response.text()
  const charset = '<meta charset="utf-8">'
  if (!html.includes("<h1") || !html.includes(charset) || !response.ok)
    throw Error(path + " " + html.slice(-500))
  mkdirSync(root + path, { recursive: true })
  const md = path === "/" ? "/index.md" : path + ".md"
  const url =
    path === "/404" ? "" : homepage + (path === "/" ? "/" : path + "/")
  const metadata = head({ title, description, url, md, entry })
  const page = html.replace(
    charset,
    () => charset + `<script>${theme}</script>` + metadata,
  )
  writeFileSync(root + path + "/index.html", page)
  if (!url) writeFileSync(root + "/404.html", page)
  else urls.push(url)
  const markdown = ["# " + title, description, url, body]
    .filter(Boolean)
    .join("\n\n")
  if (entry || path === "/docs") full.push(markdown)
  const sources =
    entry?.sources.map((s) => "## " + s.path + "\n\n" + fence(s.code)) ?? []
  writeFileSync(root + md, [markdown, ...sources].join("\n\n") + "\n")
}
writeFileSync(
  root + "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => "<url><loc>" + url.replaceAll("&", "&amp;") + "</loc></url>").join("\n")}
</urlset>
`,
)
for (const item of extras)
  full.push(
    [
      "# @solidai/" + item.name,
      item.description,
      fence(item.command, "sh"),
    ].join("\n\n"),
  )
writeFileSync(root + "/llms-full.txt", full.join("\n\n") + "\n")
writeFileSync(
  root + "/llms.txt",
  `# solidai

> ${intro}

- Solid 2 only. Use solid-js 2, @solidjs/web 2 and Tailwind CSS.
- The shadcn CLI copies editable source. Adapters support AI SDK, TanStack AI and AG-UI. You can also supply your own steps.
- ${notice}
- License: MIT.
- In components.json, set registries["@solidai"] to \`${homepage}/r/{name}.json\`.
- Add Code Block: \`${command("add-a-component")}\`.
- Connect the shadcn MCP server to a coding agent (claude, codex, cursor, vscode or opencode): \`${command("questions")}\`.

## Docs

- [Installation](${homepage}/docs.md): ${setup}
- [Full reference](${homepage}/llms-full.txt): Read the guides and item documentation in one file.

## Components

${list("components")}

## Blocks

${list("blocks")}
`,
)
