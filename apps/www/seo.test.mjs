import { strict as assert } from "node:assert"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { JSDOM } from "jsdom"
import { registry } from "../../scripts/registry.mjs"
import { base, homepage } from "../../scripts/site.mjs"

const root = import.meta.dirname + "/dist/client/"
const read = (file) => readFileSync(root + file, "utf8")
const { entries, questions, notice } = JSON.parse(
  read("../../generated/content.json"),
)
const index = read("llms.txt")
const full = read("llms-full.txt")
const files = new Set(readdirSync(root, { recursive: true }))
const { DOMParser } = new JSDOM("").window
const parser = new DOMParser()
const titles = new Set()
const descriptions = new Set()
const urls = []
const links = new Set()

function unique(set, value, min, max) {
  assert.ok(value.length >= min && value.length <= max, value)
  assert.ok(!set.has(value), "Duplicate: " + value)
  set.add(value)
}
const registryDescriptions = new Set()
const { items } = JSON.parse(read("r/registry.json"))
assert.deepEqual(
  items.map((i) => i.name),
  registry().items.map((i) => i.name),
)
for (const item of items) {
  unique(registryDescriptions, item.description, 70, 160)
  assert.ok(full.includes(item.description), item.name)
  assert.ok(
    full.includes("npx shadcn@4.24.1 add @solidai/" + item.name + "\n"),
    item.name,
  )
  assert.equal(
    JSON.parse(read("r/" + item.name + ".json")).description,
    item.description,
  )
}
assert.match(index, /^# solidai\n\n> .+/)
for (const fact of [
  "Solid 2 only",
  "Tailwind CSS",
  "AI SDK",
  "TanStack AI",
  "AG-UI",
  "MIT",
  notice,
  homepage + "/r/{name}.json",
  "npx shadcn@4.24.1 add @solidai/code-block",
  "npx shadcn@4.24.1 mcp init --client claude",
  "## Docs",
  "## Components",
  "## Blocks",
])
  assert.ok(index.includes(fact), fact)
for (const [, url] of index.matchAll(/\]\(([^)]+)\)/g)) {
  assert.ok(url.startsWith(homepage + "/"), url)
  links.add(url)
}
const png = readFileSync(root + "og.png")
assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a")
assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
assert.ok(!files.has("robots.txt"))
assert.equal(read("404.html"), read("404/index.html"))

const paths = [
  "",
  "/docs",
  "/components",
  "/blocks",
  ...entries.map((e) => e.path),
  "/404",
]
assert.deepEqual(
  [...files].filter((f) => f.endsWith("index.html")).sort(),
  paths.map((p) => (p + "/index.html").slice(1)).sort(),
)
for (const path of paths) {
  const entry = entries.find((e) => e.path === path)
  const url = homepage + path + "/"
  const html = read((path + "/index.html").slice(1))
  assert.ok(
    Buffer.from(html).subarray(0, 1024).includes('<meta charset="utf-8">'),
    url,
  )
  const doc = parser.parseFromString(html, "text/html")
  function one(selector) {
    const nodes = doc.querySelectorAll(selector)
    assert.equal(nodes.length, 1, url + " " + selector)
    return nodes[0]
  }
  const meta = (name) => one(`meta[name="${name}"]`).content
  const og = (name) => one(`meta[property="og:${name}"]`).content
  const title = one("title").textContent
  const description = meta("description")
  unique(titles, title, 15, 60)
  unique(descriptions, description, 70, 160)
  one("h1")
  one('meta[charset="utf-8"]')
  assert.equal(
    one('link[rel="icon"]').getAttribute("href"),
    base + "/assets/icon.svg",
  )
  const md = path ? path.slice(1) + ".md" : "index.md"
  assert.equal(
    one('link[rel="alternate"][type="text/markdown"]').getAttribute("href"),
    homepage + "/" + md,
  )
  for (const el of doc.querySelectorAll("[href],[src]")) {
    const target = new URL(
      el.getAttribute("href") ?? el.getAttribute("src"),
      url,
    )
    if (target.origin === new URL(homepage).origin) links.add(target.href)
  }
  const scripts = [
    ...doc.querySelectorAll('script[type="application/ld+json"]'),
  ]
  if (path === "/404") {
    assert.equal(meta("robots"), "noindex")
    assert.equal(doc.querySelector('link[rel="canonical"]'), null)
    assert.equal(scripts.length, 0)
    continue
  }
  assert.ok(!doc.querySelector('meta[name="robots"][content*="noindex"]'))
  assert.equal(one('link[rel="canonical"]').getAttribute("href"), url)
  urls.push(url)
  assert.ok(read(md).startsWith(`# ${title}\n\n${description}\n\n${url}\n`), md)
  assert.equal(og("url"), url)
  assert.equal(og("type"), entry ? "article" : "website")
  assert.equal(meta("twitter:card"), "summary_large_image")
  for (const [key, value] of Object.entries({
    title,
    description,
    image: homepage + "/og.png",
  })) {
    assert.equal(og(key), value)
    assert.equal(meta("twitter:" + key), value)
  }
  const graph = scripts.flatMap((s) => {
    assert.doesNotMatch(
      s.textContent,
      /<|FAQPage|aggregateRating|datePublished|dateModified/,
    )
    const json = JSON.parse(s.textContent)
    assert.equal(json["@context"], "https://schema.org")
    return json["@graph"]
  })
  const types = graph.map((node) => node["@type"])
  if (!path) {
    assert.equal(title, "solidai · Agent UI components for Solid 2")
    assert.deepEqual(types, ["WebSite", "SoftwareSourceCode"])
    assert.equal(
      graph[1].codeRepository,
      "https://github.com/telicity-ai/solidai",
    )
  } else if (entry) {
    const kind =
      entry.group === "lib"
        ? "utility"
        : entry.section === "blocks"
          ? "block"
          : "component"
    assert.equal(title, `${entry.title} ${kind} for Solid 2 · solidai`)
    assert.equal(
      description,
      items.find((i) => i.name === entry.name).description,
    )
    assert.equal(one("article .lede").textContent, entry.doc.split("\n")[0])
    assert.deepEqual(types, ["TechArticle", "BreadcrumbList"])
    assert.equal(graph[0].url, url)
    assert.equal(graph[0].description, description)
    assert.deepEqual(
      graph[1].itemListElement.map((row) => row.item),
      [homepage + "/", homepage + "/" + entry.section + "/", url],
    )
    assert.ok(
      index.includes(`[${entry.title}](${homepage}/${md}): ${description}`),
      md,
    )
    for (const text of [
      description,
      entry.command,
      entry.doc,
      ...entry.parts.map((row) => row.props),
    ])
      assert.ok(full.includes(text), md)
    for (const s of entry.sources)
      assert.ok(!full.includes(s.code.trim()), s.path)
  } else {
    assert.match(title, /Solid 2 · solidai$/)
    if (path === "/docs") {
      assert.equal(
        one("article section:last-child h2").textContent,
        "Questions",
      )
      assert.equal(questions.length, 5)
      for (const text of questions.flat())
        assert.ok(doc.body.textContent.includes(text), text)
      assert.ok(full.includes(read(md).trim()))
      assert.ok(
        doc.body.textContent.includes(
          "npx shadcn@4.24.1 mcp init --client claude",
        ),
      )
      assert.ok(doc.body.textContent.includes(notice))
      assert.equal(one('aside a[href="#ag-ui"]').textContent, "AG-UI")
      assert.ok(doc.body.textContent.includes("npm install @solidai/ag-ui"))
      assert.ok(
        doc.body.textContent.includes(
          "for (const event of events) view.apply(event)",
        ),
      )
      assert.ok(index.includes(homepage + "/docs.md"))
    } else {
      assert.deepEqual(
        [...doc.querySelectorAll(".gi > p")].map((p) => p.textContent),
        entries.filter((e) => "/" + e.section === path).map((e) => e.lede),
      )
    }
  }
}
const sitemap = parser.parseFromString(read("sitemap.xml"), "application/xml")
assert.equal(sitemap.documentElement.localName, "urlset")
assert.equal(sitemap.querySelector("lastmod"), null)
assert.deepEqual(
  [...sitemap.querySelectorAll("url > loc")].map((n) => n.textContent).sort(),
  urls.sort(),
)
for (const href of links) {
  const { pathname, hash } = new URL(href)
  assert.ok(pathname.startsWith(base + "/"), href)
  const file =
    pathname.slice(base.length + 1) +
    (pathname.endsWith("/") ? "index.html" : "")
  assert.ok(files.has(file) && statSync(root + file).isFile(), href)
  if (hash)
    assert.ok(
      read(file).includes('id="' + decodeURIComponent(hash.slice(1)) + '"'),
      href,
    )
}
console.log(
  "Passed SEO checks for",
  urls.length,
  "pages, 404 and",
  links.size,
  "internal links",
)
