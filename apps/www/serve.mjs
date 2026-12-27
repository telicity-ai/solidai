import { readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, resolve } from "node:path"

const root = resolve(import.meta.dirname, "dist/client")
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".md": "text/markdown",
  ".json": "application/json",
  ".txt": "text/plain",
}
export function serve(port = 0) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname
    let file = resolve(root, "." + path)
    if (statSync(file, { throwIfNoEntry: false })?.isDirectory())
      file += "/index.html"
    if (
      !file.startsWith(root + "/") ||
      !statSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      file = root + "/404.html"
      res.statusCode = 404
    }
    res.setHeader(
      "Content-Type",
      (types[extname(file)] ?? "application/octet-stream") + "; charset=utf-8",
    )
    res.end(readFileSync(file))
  })
  return server.listen(port, "127.0.0.1")
}
if (process.argv[1] === import.meta.filename) {
  const origin = new URL(process.env.SITE_URL ?? "http://localhost:4173")
  const port = Number(origin.port || 4173)
  serve(port)
  console.log("http://localhost:" + port)
}
