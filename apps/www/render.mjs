import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { base } from "../../scripts/site.mjs"
import { handleRequest } from "./dist/server/server.js"

const { entries, docs, homepage, notice } = JSON.parse(
  readFileSync("generated/content.json"),
)
const root = "dist/client"
const attr = (text) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
const fence = (text, lang = "tsx") =>
  "```" + lang + "\n" + text.trim() + "\n```"
const list = (section) =>
  entries
    .filter((e) => e.section === section)
    .map((e) => `- [${e.title}](${homepage}${e.path}.md) — ${e.description}`)
    .join("\n")
const pages = [
  [
    "/",
    "solidual",
    "Agent UI components for Solid 2\n\n" +
      notice +
      "\n\n" +
      list("components"),
  ],
  [
    "/docs",
    "Installation",
    docs
      .map(
        (d) =>
          "## " +
          d.title +
          "\n\n" +
          d.text +
          (d.code ? "\n\n" + fence(d.code, d.lang) : ""),
      )
      .join("\n\n"),
  ],
  ["/components", "Components", list("components")],
  ...(list("blocks") ? [["/blocks", "Blocks", list("blocks")]] : []),
  ...entries.map((e) => [
    e.path,
    e.title,
    [
      e.description,
      notice,
      fence(e.command, "sh"),
      fence(e.demo),
      e.doc,
      ...e.parts.map((row) => row.part + " — `" + row.props + "`"),
      ...e.sources.map((s) => "## " + s.path + "\n\n" + fence(s.code)),
    ].join("\n\n"),
  ]),
  ["/404", "Page not found", "Return to [solidual](" + homepage + ")."],
]
let index = "# solidual\n\n> Agent UI components for Solid 2\n\n"
for (const [path, title, markdown] of pages) {
  const response = await handleRequest(new Request(homepage + path))
  const html = await response.text()
  if (!html.includes("<h1") || !response.ok)
    throw Error(path + " " + html.slice(-500))
  mkdirSync(root + path, { recursive: true })
  const md = path === "/" ? "/index.md" : path + ".md"
  const about =
    entries.find((e) => e.path === path)?.description ??
    "Agent UI components for Solid 2"
  const head = readFileSync("src/theme.js", "utf8")
  const page = html.replace(
    "<head>",
    `<head><script>${head}</script><title>${title === "solidual" ? title : title + " · solidual"}</title><meta name="description" content="${attr(about)}"><link rel="icon" href="data:,"><link rel="alternate" type="text/markdown" href="${base}${md}">`,
  )
  writeFileSync(root + path + "/index.html", page)
  writeFileSync(root + md, "# " + title + "\n\n" + markdown + "\n")
  if (path === "/404") writeFileSync(root + "/404.html", page)
  else index += `- [${title}](${homepage}${md})\n`
}
writeFileSync(root + "/llms.txt", index)
