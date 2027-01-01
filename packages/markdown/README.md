# @solidai/markdown

Render streaming Markdown in Solid 2 with URL checks and custom renderers for links, images and code.

The @solidai packages are unpublished. Follow the [local registry setup](https://telicity-ai.github.io/solidai/docs/#ai-sdk-manual-setup) and copy the printed registry line into your project's `.npmrc` before running this command.

```sh
npm install @solidai/markdown
```

Pass the full answer on each update.
Elements keep their identity as long as their position and type stay the
same. Custom renderers receive reactive props. Read them in JSX so changes
reach the page. No styles are included.
The API may change in minor releases during 0.x.

```tsx
import { Markdown } from "@solidai/markdown"

export function Answer(props: { text: string }) {
  return <Markdown text={props.text} />
}
```

## Untrusted text

Raw HTML tokens are dropped. Text and code stay text. Links that fail
`safeHref` keep their labels. The check allows HTTP(S) URLs, mailto links
and relative paths, including fragments. It rejects protocol-relative URLs,
backslashes, whitespace, controls and Unicode format characters.
It checks the address syntax, not the destination's reputation.

Images show alt text by default. Fetching a model-selected URL can leak
conversation data. Only opt in with an origin policy you trust.

- `link` receives checked `href`, optional title and rendered children.
- `image` receives checked `src`, alt text and optional title.
- `code` receives code and the first language tag. Use it for highlighting,
  math or diagrams. Treat all callback data as untrusted.

## Limits

Task boxes are read-only. Open code fences render as code. Unfinished
emphasis such as `**bol` stays literal until it closes. Guessing a closing
delimiter would change answers that end there. Only common named entities
and numeric references are decoded. Beyond 48 recursive lexer calls the
answer falls back to text.

The parser reuses a prefix ending at a blank line after a paragraph. HTML
can carry parsing state across blocks, so the prefix stops before it.
Reference definitions trigger a full parse to update earlier links.
A single long block can still require a full parse.

## Parse time

On an Apple M4 with Node 26.15.0 and marked 18.4.4, 500 updates of 100
characters grew a sample answer to 50,000 characters. It repeated paragraphs
with emphasis, links and inline code. Parsing the last update took 0.044 ms
with reuse and 2.31 ms from scratch. Peak times were 0.081 ms and 17.91 ms
respectively. These are one run, excluding DOM work. After building, run
`node test/bench.mjs` in this directory to repeat it.

In headless Chromium 159 on the same M4, one 100-character append took
0.2 ms from setting the signal through Solid's flush. The sample ended at
50,000 characters with 20,000 characters of code in an open fence after
paragraphs like those above. This Vitest browser measurement includes parsing
and DOM updates with the default renderer. It excludes layout and paint.
