import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { parseSync, Visitor } from "oxc-parser"

export const json = (path) => JSON.parse(readFileSync(path, "utf8"))
export const packages = readdirSync("packages", { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
export function registry(dir = "registry") {
  const items = readdirSync(dir, { recursive: true })
    .filter((p) => p.endsWith(".meta.json"))
    .sort()
    .map((p) => json(`${dir}/${p}`))
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "solidual",
    homepage: new URL(process.env.SITE_URL ?? "http://localhost:4173").origin,
    items,
  }
}
const solid = /^(solid-js|@solidjs\/web)(?=[@/]|$)/

function imports(path, source) {
  const { program, errors } = parseSync(path, source)
  if (errors.length) throw Error(`${path}: ${errors[0].message}`)
  const names = []
  function add(node) {
    if (node.source) names.push(node.source.value)
  }
  new Visitor({
    ImportDeclaration: add,
    ExportNamedDeclaration: add,
    ExportAllDeclaration: add,
    ImportExpression: add,
  }).visit(program)
  return names
}
export function check(items, read = (path) => readFileSync(path, "utf8")) {
  const owners = new Map()
  const names = new Set(packages)
  const strip = (p) => p.replace(/\.[jt]sx?$/, "")
  for (const item of items) {
    if (!item.name || names.has(item.name))
      throw Error(`Duplicate name: ${item.name}`)
    names.add(item.name)
    if (!item.description?.trim()) throw Error(`${item.name}: description`)
    // The project already has Solid. Listing it would let an install change its version.
    if (item.dependencies?.some((dep) => solid.test(dep)))
      throw Error(`${item.name}: dependencies must not list Solid`)
    for (const f of item.files ?? []) owners.set(strip(f.path), item.name)
  }
  for (const item of items)
    for (const { path } of item.files ?? []) {
      if (!/\.[jt]sx?$/.test(path)) continue
      for (const id of imports(path, read(path))) {
        if (!id) throw Error(`${path}: expected literal import`)
        if (id.startsWith(".") || solid.test(id)) continue
        if (id.startsWith("~/registry/")) {
          const owner = owners.get(strip(id.slice(2)))
          if (
            !owner ||
            (owner !== item.name &&
              !item.registryDependencies?.includes(`@solidual/${owner}`))
          )
            throw Error(`${path}: registryDependencies ${id}`)
        } else {
          const pkg = id
            .split("/")
            .slice(0, id.startsWith("@") ? 2 : 1)
            .join("/")
          if (
            !item.dependencies?.some(
              (dep) => dep === pkg || dep.startsWith(`${pkg}@`),
            )
          )
            throw Error(`${path}: dependencies ${pkg}`)
        }
      }
    }
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const data = registry()
  if (process.argv.includes("--check")) check(data.items)
  else writeFileSync("registry.json", JSON.stringify(data, null, 2))
}
