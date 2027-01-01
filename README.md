# solidai

solidai is a library of agent UI components for Solid 2. Build chat, review tool calls and approve changes with editable components or start from a [complete screen](https://telicity-ai.github.io/solidai/blocks/). Adapters connect AI SDK and TanStack AI to the same six step states.

**What is inside:** Message Scroller, Prompt Input, Stream Text, Trace, Tool, Approval, Question, Plan Review, Diff, Terminal, Agent Inbox, Waterfall, [and more](https://telicity-ai.github.io/solidai/components/), plus the primitives they are built on.

In a Solid 2 project with Tailwind CSS, merge this registry into `components.json` and keep your aliases and CSS path.

```json
{
  "registries": {
    "@solidai": "https://telicity-ai.github.io/solidai/r/{name}.json"
  }
}
```

Copy [Code Block](https://telicity-ai.github.io/solidai/components/code-block/) into your project with the shadcn CLI.

```sh
npx shadcn@4.24.1 add @solidai/code-block
```

> The `@solidai` npm packages are not published yet. Components that use them and the SDK examples need a [local package registry](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup).

- **See it:** https://telicity-ai.github.io/solidai/
- **Run it here:** `npx -y pnpm@12.31.0 install`, then `npx -y pnpm@12.31.0 build` and `npx -y pnpm@12.31.0 site`. The page is at http://localhost:4173.
- **Build it:** start with [AGENTS.md](AGENTS.md). The documentation is in Korean.

| | |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Who it is for and what it does |
| [DESIGN.md](DESIGN.md) | Color, type, spacing, shape and motion |
| [docs/decisions.md](docs/decisions.md) | What is decided, why, and what is still open |
| [docs/architecture.md](docs/architecture.md) | Repository, registry, tokens and tests |
| [docs/solid-2.md](docs/solid-2.md) | Rules for writing Solid 2 code here |
| [docs/packages.md](docs/packages.md) | The five npm packages |
| [docs/components.md](docs/components.md) | 23 primitives, 37 components, 4 blocks |
| [docs/roadmap.md](docs/roadmap.md) | Work packages, order and definition of done |
| [docs/reference](docs/reference) | Code that was run and tested |

MIT. Notices for ported code are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Development

Use Node 24 and pnpm 12.31.0, then run `pnpm install`. If pnpm is not installed, use `npx -y pnpm@12.31.0` in place of `pnpm`. If Chromium is missing, run `pnpm exec playwright install --no-shell chromium`.

- `pnpm check` builds the packages and the demo, then runs the type check, Biome, Vitest, the registry check and the reference code tests. It installs the reference code dependencies separately with npm.
- `pnpm demo` shows the default export of every `registry/**/*.demo.tsx`. Each description is in the `.doc.md` file with the same name.
- `pnpm registry` collects the `.meta.json` files into `registry.json`. `pnpm registry:check` checks names, descriptions and dependencies.
- `pnpm test:install cn` installs that item's source into a temporary project. Use `probe` instead of `cn` to also test the local npm packages and path rewriting. Both need an internet connection to download other dependencies.
- `*.browser.test.tsx` files run in Chromium and other `*.test.tsx` files run in jsdom. If a test should cause a warning, call `expectWarning(/WARNING_CODE/)` from `~/test/setup` once in that test.

The five packages share one version number. During 0.x, the public API can change in a minor release.
