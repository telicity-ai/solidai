import { base, homepage } from "../../scripts/site.mjs"

const attr = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
const image = homepage + "/og.png"
const alt = "solidai approval card and file diff for a staging migration"
const repo = "https://github.com/telicity-ai/solidai"

function structured(entry, url, title, description) {
  const graph = []
  if (url === homepage + "/") {
    graph.push(
      { "@type": "WebSite", name: "solidai", url, description },
      {
        "@type": "SoftwareSourceCode",
        name: "solidai",
        url,
        description,
        codeRepository: repo,
        programmingLanguage: "TypeScript",
        license: repo + "/blob/main/LICENSE",
      },
    )
  } else if (entry) {
    const section = entry.section === "blocks" ? "Blocks" : "Components"
    graph.push(
      { "@type": "TechArticle", headline: title, description, url, image },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          ["solidai", homepage + "/"],
          [section, homepage + "/" + entry.section + "/"],
          [entry.title, url],
        ].map(([name, item], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item,
        })),
      },
    )
  }
  if (!graph.length) return ""
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  })
  return (
    '<script type="application/ld+json">' +
    json.replaceAll("<", "\\u003c") +
    "</script>"
  )
}

export function head({ title, description, url, md, entry }) {
  const tags = [
    `<title>${attr(title)}</title>`,
    `<meta name="description" content="${attr(description)}">`,
    `<link rel="icon" href="${base}/assets/icon.svg">`,
    `<link rel="alternate" type="text/markdown" href="${homepage}${md}">`,
  ]
  if (!url) return tags.join("") + '<meta name="robots" content="noindex">'
  tags.push(`<link rel="canonical" href="${url}">`)
  const shared = { title, description, image, "image:alt": alt }
  const og = {
    ...shared,
    url,
    type: entry ? "article" : "website",
    site_name: "solidai",
    "image:width": "1200",
    "image:height": "630",
  }
  for (const [key, value] of Object.entries(og))
    tags.push(`<meta property="og:${key}" content="${attr(value)}">`)
  for (const [key, value] of Object.entries({
    ...shared,
    card: "summary_large_image",
  }))
    tags.push(`<meta name="twitter:${key}" content="${attr(value)}">`)
  return tags.join("") + structured(entry, url, title, description)
}
