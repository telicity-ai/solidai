// The docs site can live below a path, such as https://example.github.io/solidual.
const url = new URL(process.env.SITE_URL ?? "http://localhost:4173")
export const base = url.pathname.replace(/\/$/, "")
export const homepage = url.origin + base
export const port = Number(url.port || 4173)
