import { execFileSync, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { once } from "node:events"
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { runServer } from "verdaccio"
import { check, json, packages, registry } from "./registry.mjs"

const item = process.argv[2]?.replace(/^@solidual\//, "")
const data = registry()
if (item === "probe") data.items.push(...registry("test/fixture").items)
if (item !== "--all" && !data.items.some((i) => i.name === item))
  throw Error(`Unknown registry item: ${item}`)
check(data.items)
const temp = mkdtempSync(join(tmpdir(), "install-"))

const env = {
  PATH: process.env.PATH,
  HOME: temp,
  DISABLE_TELEMETRY: "1",
  npm_config_userconfig: join(temp, "npmrc"),
  npm_config_globalconfig: join(temp, "globalrc"),
  npm_config_update_notifier: "false",
  npm_config_audit: "false",
  npm_config_fund: "false",
  npm_config_fetch_retries: "1",
  npm_config_ignore_scripts: "true",
}
const children = new Set()
const servers = []
function stop() {
  for (const child of children)
    try {
      // A command that failed to start has no process.
      if (!child.pid) continue
      process.kill(-child.pid, "SIGKILL")
    } catch (error) {
      if (error.code !== "ESRCH") throw error
    }
  for (const server of servers) {
    server.close()
    server.closeAllConnections()
  }
  rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
}
setTimeout(
  () => {
    console.error("Installation timed out")
    stop()
    process.exit(1)
  },
  item === "--all" ? 720000 : 180000,
).unref()
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stop()
    process.exit(130)
  })
async function run(cmd, args, cwd) {
  const child = spawn(cmd, args, { cwd, env, stdio: "inherit", detached: true })
  children.add(child)
  const [code] = await once(child, "exit")
  children.delete(child)
  if (code !== 0) throw Error(`${cmd} failed: ${code}`)
}
async function listen(server) {
  servers.push(server)
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  return `http://127.0.0.1:${server.address().port}`
}
async function upload(base, id) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base))
    throw Error("Expected loopback registry")
  const dir = resolve("packages", id)
  await run("pnpm", ["pack", "--pack-destination", temp], dir)
  const pkg = json(`${dir}/package.json`)
  const file = `solidual-${id}-${pkg.version}.tgz`
  const tar = readFileSync(join(temp, file))
  const manifest = JSON.parse(
    execFileSync("tar", ["-xOf", join(temp, file), "package/package.json"], {
      encoding: "utf8",
    }),
  )
  manifest.dist = {
    tarball: `${base}/${pkg.name}/-/${file}`,
    shasum: createHash("sha1").update(tar).digest("hex"),
  }
  const result = await fetch(`${base}/${pkg.name.replace("/", "%2f")}`, {
    method: "PUT",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: pkg.name,
      _id: pkg.name,
      "dist-tags": { latest: pkg.version },
      versions: { [pkg.version]: manifest },
      _attachments: {
        [file]: {
          content_type: "application/octet-stream",
          data: tar.toString("base64"),
          length: tar.length,
        },
      },
    }),
  })
  if (!result.ok) throw Error(await result.text())
}
async function main() {
  const base = await listen(
    await runServer({
      storage: join(temp, "storage"),
      self_path: join(temp, "config.yaml"),
      uplinks: {},
      packages: { "@solidual/*": { access: "$all", publish: "$all" } },
      log: { type: "stdout", level: "error" },
    }),
  )
  await run("pnpm", ["-r", "run", "build"], process.cwd())
  for (const id of packages) await upload(base, id)
  const index = join(temp, "registry.json")
  writeFileSync(index, JSON.stringify(data))
  await run("shadcn", ["build", index, "-o", join(temp, "r")], process.cwd())
  const url = await listen(
    createServer((req, res) => {
      if (
        !/^\/[\w-]+\.json$/.test(req.url) ||
        !readdirSync(join(temp, "r")).includes(req.url.slice(1))
      ) {
        res.writeHead(404).end()
        return
      }
      res.setHeader("content-type", "application/json")
      res.end(readFileSync(join(temp, "r", req.url)))
    }),
  )
  const queue =
    item === "--all" ? data.items.map((entry) => entry.name) : [item]
  async function worker() {
    while (queue.length) {
      const name = queue.shift()
      await install(
        name,
        base,
        process.env.TEST_SITE ? `${process.env.TEST_SITE}/r` : url,
      )
      console.log("Installed", name)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
}
async function install(item, base, url) {
  const app = join(temp, item)
  mkdirSync(app)
  writeFileSync(join(app, ".npmrc"), `@solidual:registry=${base}/\n`)
  const write = (path, value) =>
    writeFileSync(
      join(app, path),
      typeof value === "string" ? value : JSON.stringify(value),
    )
  const deps = json("package.json").devDependencies
  write("package.json", {
    private: true,
    type: "module",
    dependencies: Object.fromEntries(
      [
        "solid-js",
        "@solidjs/web",
        "@solidjs/vite-plugin",
        "vite",
        "typescript",
        "tailwindcss",
        "@tailwindcss/vite",
      ].map((name) => [name, deps[name]]),
    ),
  })
  write("tsconfig.json", {
    compilerOptions: {
      ...json("tsconfig.json").compilerOptions,
      types: ["vite/client"],
      paths: { "~/*": ["./src/*"] },
    },
    include: ["src"],
  })
  write("components.json", {
    style: "new-york",
    rsc: false,
    tsx: true,
    tailwind: {
      config: "",
      css: "src/app.css",
      baseColor: "neutral",
      cssVariables: true,
    },
    aliases: {
      components: "~/components",
      utils: "~/lib/utils",
      ui: "~/components/ui",
      lib: "~/lib",
      hooks: "~/hooks",
    },
    registries: { "@solidual": `${url}/{name}.json` },
  })
  mkdirSync(join(app, "src"))
  write(
    "src/app.css",
    '@import "tailwindcss"; @source inline("rounded-card text-waiting"); :root { --background: #123456; }',
  )
  write("index.html", '<script type="module" src="/src/main.tsx"></script>')
  write(
    "src/main.tsx",
    'import "./app.css";import.meta.glob(["./**/*.{ts,tsx}", "!./main.tsx"], {eager:true})',
  )
  write(
    "vite.config.js",
    'import solid from "@solidjs/vite-plugin"; import tailwind from "@tailwindcss/vite"; export default {plugins:[tailwind(),solid()],resolve:{alias:{"~":import.meta.dirname+"/src"}}}',
  )
  await run("npm", ["install"], app)
  const args = ["add", `@solidual/${item}`, "-y"]
  if (process.env.TEST_SITE)
    await run("npx", ["-y", "shadcn@4.24.1", ...args], app)
  else await run("shadcn", args, app)
  for (const file of data.items.find((i) => i.name === item).files ?? []) {
    const installed = readdirSync(join(app, "src"), { recursive: true })
    if (
      !installed.some(
        (path) => path.split("/").at(-1) === file.path.split("/").at(-1),
      )
    )
      throw Error(`Missing installed file ${file.path}`)
  }
  const lock = json(join(app, "package-lock.json")).packages
  for (const [name, pkg] of Object.entries(lock)) {
    if (/node_modules\/(react|react-dom|@types\/react)(\/|$)/.test(name))
      throw Error(name)
    if (
      name.includes("node_modules/@solidual/") &&
      !pkg.resolved.startsWith(`${base}/`)
    )
      throw Error(`Non-local package ${name}`)
  }
  if (item === "probe" && !lock["node_modules/@solidual/core"])
    throw Error("Missing core")
  for (const path of readdirSync(join(app, "src"), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (
      path.isFile() &&
      readFileSync(join(path.parentPath, path.name), "utf8").includes(
        "~/registry",
      )
    )
      throw Error(path.name)
  }
  for (const cmd of ["tsc", "vite"])
    await run(
      join(app, "node_modules/.bin", cmd),
      cmd === "vite" ? ["build"] : [],
      app,
    )
  const cssDir = join(app, "dist/assets")
  if (
    item === "tokens" ||
    data.items
      .find((i) => i.name === item)
      ?.registryDependencies?.includes("@solidual/tokens")
  ) {
    const css = readdirSync(cssDir)
      .filter((path) => path.endsWith(".css"))
      .map((path) => readFileSync(join(cssDir, path), "utf8"))
      .join("")
    for (const marker of [
      ".rounded-card",
      ".text-waiting",
      "--waiting:",
      ".dark",
      item === "theme" ? "--foreground:" : "#123456",
    ])
      if (!css.includes(marker)) throw Error(`Missing installed CSS ${marker}`)
  }
}
try {
  await main()
} finally {
  stop()
}
