import { render } from "@solidjs/web"
import { createSignal, flush, onCleanup } from "solid-js"
import { expect, test } from "vitest"
import { Markdown, safeHref } from "../src/index"

const mount = (start: string) => {
  const el = document.createElement("div")
  const [text, set] = createSignal(start)
  const dispose = render(() => <Markdown text={text()} />, el)
  flush()
  return {
    el,
    set: (v: string) => {
      set(v)
      flush()
    },
    dispose,
  }
}
test("finished blocks keep their DOM while text streams in", () => {
  const full =
    "# Plan\n\nFirst **bold** paragraph.\n\n- one\n- two `x`\n\n```ts\nconst a = 1\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nLast [link](https://a.dev)."
  const { el, set, dispose } = mount("")
  let p: Element | null = null
  for (let i = 1; i <= full.length; i++) {
    set(full.slice(0, i))
    if (full.slice(0, i).endsWith("- one")) p = el.querySelector("p")
  }
  expect(p).toBeTruthy()
  expect(el.querySelector("p")).toBe(p)
  const whole = mount(full)
  expect(el.outerHTML).toBe(whole.el.outerHTML)
  expect(el.outerHTML).toMatchInlineSnapshot(
    `"<div><div role="heading" aria-level="3" data-depth="1">Plan</div><p>First <strong>bold</strong> paragraph.</p><ul><li>one</li><li>two <code>x</code></li></ul><pre tabindex="0"><code>const a = 1</code></pre><div data-slot="table" tabindex="0"><table><thead><tr><th scope="col">a</th><th scope="col">b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div><p>Last <a target="_blank" rel="noopener noreferrer" href="https://a.dev">link</a>.</p></div>"`,
  )
  dispose()
  whole.dispose()
})
test("unsafe input", () => {
  const { el, dispose } = mount(
    "<img src=x onerror=alert(1)>\n\nhi <b onclick=x>there</b> [a](javascript:alert(1)) [b](java&#115;cript:alert(1)) [c](data:text/html,x) [d](//evil.dev) [e](/docs) [f](https://a.dev/?a=1&amp;b=2) ![pic](https://a.dev/x.png) AT&amp;T 1 &lt; 2",
  )
  expect(el.querySelectorAll("img,b,[onclick]").length).toBe(0)
  expect(
    [...el.querySelectorAll("a")].map((a) => a.getAttribute("href")),
  ).toEqual(["/docs", "https://a.dev/?a=1&b=2"])
  expect(el.textContent).toContain("AT&T 1 < 2")
  for (const bad of [
    "JaVaScRiPt:x",
    "java\nscript:x",
    " javascript:x",
    "vbscript:x",
    "file:///etc",
    "\\\\evil",
    "",
  ])
    expect(safeHref(bad)).toBeUndefined()
  for (const ok of ["https://a.dev", "mailto:a@b.c", "#x", "docs/a:b"])
    expect(safeHref(ok)).toBe(ok)
  dispose()
})
test("streaming ends the same as rendering at once", () => {
  const parts = [
    "- [x] yes\n- [ ] no",
    "[ref][]",
    "[ref]: /new 'title'",
    "> > nested",
    "~~~txt\n# raw\n~~~",
    "unclosed **bold",
    "🙂 한글",
    "a\r\n\r\nb",
    "<https://example.com>",
    "<a>open",
    "www.example.com",
    "0. first",
    "***x***",
    "![a][a]",
    "a | b\n:-|--:\n[x][a] | x",
    "x &lt; &#65;",
    "[x](#frag)",
    "# T *x*",
    "See [docs][a] and **[more][a]**.",
    "[a]: https://a.dev",
    "- a\n- b\n  - c",
    "1. x\n2. y",
    "> q\n> r",
    "```js\nlet a = 1\n```",
    "~~s~~ `c` _e_",
    "| a | b |\n|---|---|\n| 1 | **2** |",
    "Title\n===",
    "---",
    "<div>raw</div>",
    "a  \nb",
    "![i](x.png) &amp; [j](javascript:x)",
    "    indented",
    "* one\n\n  two",
  ]
  let seed = 7
  const rnd = (n: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
  for (let n = 0; n < 200; n++) {
    const doc = Array.from(
      { length: 2 + rnd(5) },
      () => parts[rnd(parts.length)],
    ).join(rnd(4) ? "\n\n" : "\n")
    const live = mount("")
    for (let i = 0; i <= doc.length; i += 1 + rnd(6)) live.set(doc.slice(0, i))
    live.set(doc)
    for (const edit of [
      doc,
      doc.slice(0, rnd(doc.length)),
      parts[rnd(parts.length)] ?? "",
      doc,
    ]) {
      live.set(edit)
      const whole = mount(edit)
      expect(live.el.outerHTML, edit).toBe(whole.el.outerHTML)
      whole.dispose()
    }
    live.dispose()
  }
})

test("URLs are checked before default or custom rendering", () => {
  const bad = [
    "jAvAsCrIpT:x",
    "java&#115;cript:x",
    "javascript&#x3a;x",
    "javascript&colon;x",
    "java&Tab;script:x",
    "java&#10;script:x",
    "java\tscript:x",
    "java\nscript:x",
    "java\u0001script:x",
    "java\u0000script:x",
    "java\u200bscript:x",
    "\ufeffjavascript:x",
    "//evil",
    "&#47;/evil",
    "/\\evil",
    "\\\\evil",
    "data:text/html,x",
    "vbscript:x",
    "file:///x",
    "ftp://x",
    "blob:x",
  ]
  const text =
    bad.map((url) => `[bad](${url}) ![alt](${url})`).join("\n\n") +
    `

# [bad](javascript:x) [ok](/heading)

- [bad][a]
- <javascript:x>
- <https://example.com>

| [bad](data:x) | ok |
|---|---|
| [bad][a] | [ok](#good) |

[a]: javascript:x

![&lt;img onerror=x&gt;](/ok "&quot; onerror=x") [ok](HtTpS://example.com "A &amp; B")`
  for (const custom of [false, true]) {
    const el = document.createElement("div")
    const dispose = render(
      () => (
        <Markdown
          text={text}
          link={
            custom
              ? (p) => (
                  <a data-custom href={p.href} title={p.title}>
                    {p.children}
                  </a>
                )
              : undefined
          }
          image={
            custom
              ? (p) => <img src={p.src} alt={p.alt} title={p.title} />
              : undefined
          }
        />
      ),
      el,
    )
    flush()
    expect(
      Array.from(el.querySelectorAll("a"), (a) => a.getAttribute("href")),
    ).toEqual([
      "/heading",
      "https://example.com",
      "#good",
      "HtTpS://example.com",
    ])
    expect(el.querySelectorAll("[data-custom]")).toHaveLength(custom ? 4 : 0)
    expect(el.querySelectorAll("img")).toHaveLength(custom ? 1 : 0)
    expect(el.querySelector("[onerror]")).toBeNull()
    if (custom) {
      const img = el.querySelector("img")
      expect(img?.getAttribute("src")).toBe("/ok")
      expect(img?.alt).toBe("<img onerror=x>")
      expect(img?.title).toBe('" onerror=x')
    }
    dispose()
  }
})

test("unfinished syntax stays literal until closed, including late references", () => {
  const live = mount("Keep\n\n[one][a]\n\n**bol")
  const first = live.el.firstChild
  expect(live.el.textContent).toContain("**bol")
  live.set("Keep\n\n[one][a]\n\n**bold**\n\n[a]: /late")
  expect(live.el.firstChild).toBe(first)
  expect(live.el.querySelector("strong")?.textContent).toBe("bold")
  expect(live.el.querySelector("a")?.getAttribute("href")).toBe("/late")
  live.set("- [x] done\n- [ ] next")
  expect(
    Array.from(live.el.querySelectorAll("input"), (i) => [
      i.disabled,
      i.checked,
    ]),
  ).toEqual([
    [true, true],
    [true, false],
  ])
  live.dispose()
})

test("deep input recovers on the next update", () => {
  const live = mount("")
  for (const doc of [
    `${"> ".repeat(2000)}end`,
    `${"[".repeat(2000)}end${"]".repeat(2000)}`,
    `${"*".repeat(2000)}end${"*".repeat(2000)}`,
  ]) {
    live.set(doc)
    expect(live.el.textContent).toContain("end")
  }
  live.set("**ok**")
  expect(live.el.querySelector("strong")?.textContent).toBe("ok")
  live.dispose()
})

test("custom code receives the open fence without interpreting its contents", () => {
  const el = document.createElement("div")
  const dispose = render(
    () => (
      <Markdown
        text={"```ts example\n<img src=x>"}
        code={(p) => <pre data-lang={p.lang}>{p.code}</pre>}
      />
    ),
    el,
  )
  flush()
  expect(el.querySelector("pre")?.dataset.lang).toBe("ts")
  expect(el.textContent).toBe("<img src=x>")
  expect(el.querySelector("img")).toBeNull()
  dispose()
})

test("growing blocks keep their elements at every level", () => {
  for (const [start, end] of [
    ["Hello **x** wor", "Hello **x** world"],
    ["# Heading", "## Heading grows"],
    ["> **one**", " > **one** two"],
    ["- one\n- two", "- one\n- two\n- three"],
    [
      "| a | b |\n|---|---|\n| **x** | y |",
      "| a | b |\n|---|---|\n| **x** | y |\n| 3 | 4 |",
    ],
    ["[**x**](/a)", "[**y**](/b)"],
    ["```ts\none", "```ts\none\ntwo"],
  ] as const) {
    const live = mount(start)
    const old = Array.from(live.el.querySelectorAll("*"))
    expect(old.length).toBeGreaterThan(0)
    live.set(end)
    const next = live.el.querySelectorAll("*")
    for (const [i, el] of old.entries()) expect(next[i], end).toBe(el)
    live.dispose()
  }
})

test("custom renderers receive live props and only unmount when removed", () => {
  const el = document.createElement("div")
  const [value, set] = createSignal("")
  const mounts: string[] = []
  const disposed: string[] = []
  function track(name: string) {
    mounts.push(name)
    onCleanup(() => {
      disposed.push(name)
    })
  }
  const dispose = render(
    () => (
      <Markdown
        text={value()}
        link={(p) => {
          track("link")
          return (
            <a href={p.href} title={p.title}>
              {p.children}
            </a>
          )
        }}
        image={(p) => {
          track("image")
          return <img src={p.src} alt={p.alt} title={p.title} />
        }}
        code={(p) => {
          track("code")
          return <pre data-lang={p.lang}>{p.code}</pre>
        }}
      />
    ),
    el,
  )
  for (let i = 1; i <= 50; i++) {
    set(
      `[**${i}**](/l${i} "L${i}") ![a${i}](/i${i} "I${i}")\n\n\`\`\`lang${i}\n${"line\n".repeat(i)}`,
    )
    flush()
    const link = el.querySelector("a")
    const img = el.querySelector("img")
    const code = el.querySelector("pre")
    expect(link?.getAttribute("href")).toBe(`/l${i}`)
    expect(link?.title).toBe(`L${i}`)
    expect(link?.textContent).toBe(String(i))
    expect(img?.getAttribute("src")).toBe(`/i${i}`)
    expect(img?.title).toBe(`I${i}`)
    expect(img?.alt).toBe(`a${i}`)
    expect(code?.dataset.lang).toBe(`lang${i}`)
    expect(code?.textContent?.trim()).toBe("line\n".repeat(i).trim())
  }
  expect(mounts.sort()).toEqual(["code", "image", "link"])
  expect(disposed).toEqual([])
  dispose()
  expect(disposed.sort()).toEqual(mounts)
})

test("safe and unsafe reference updates toggle default and custom output", () => {
  for (const custom of [true, false]) {
    const el = document.createElement("div")
    const [url, set] = createSignal("/ok")
    const dispose = render(
      () => (
        <Markdown
          text={`[label][a] ![alt][a]\n\n[a]: ${url()}`}
          link={custom ? (p) => <a href={p.href}>{p.children}</a> : undefined}
          image={custom ? (p) => <img src={p.src} alt={p.alt} /> : undefined}
        />
      ),
      el,
    )
    for (const next of [
      "/ok",
      "javascript:x",
      "/back",
      "//evil",
      "https://example.com",
    ]) {
      set(next)
      flush()
      const safe = next !== "javascript:x" && next !== "//evil"
      expect(el.querySelector("a")?.getAttribute("href")).toBe(
        safe ? next : undefined,
      )
      expect(el.querySelector("img")?.getAttribute("src")).toBe(
        safe && custom ? next : undefined,
      )
      if (!safe) expect(el.textContent).toBe("label alt")
    }
    dispose()
  }
})
