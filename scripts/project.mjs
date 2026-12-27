import { json } from "./registry.mjs"
export function project(url) {
  const deps = json("package.json").devDependencies
  const pkg = {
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
  }
  const ts = {
    compilerOptions: {
      ...json("tsconfig.json").compilerOptions,
      types: ["vite/client"],
      paths: { "~/*": ["./src/*"] },
    },
    include: ["src"],
  }
  const components = {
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
  }
  return { pkg, ts, components }
}
