import { readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, resolve } from "node:path"
import { base, port } from "../../scripts/site.mjs"

const root = resolve(import.meta.dirname, "dist/client")
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".md": "text/markdown",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain",
}
export function serve(port = 0) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname
    let file = resolve(root, "." + path.slice(base.length))
    if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
      // GitHub Pages also sends folders to the address with a final slash.
      if (!path.endsWith("/")) {
        res.writeHead(301, { Location: path + "/" }).end()
        return
      }
      file += "/index.html"
    }
    if (
      !path.startsWith(base + "/") ||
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
  serve(port)
  console.log("http://localhost:" + port + base + "/")
}
