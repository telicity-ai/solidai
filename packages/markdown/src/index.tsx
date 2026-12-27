import type { MarkedToken, Token } from "marked"
import { createMemo, type Element, For, Show } from "solid-js"
import { createParser } from "./parse.js"

export interface MarkdownProps {
  text: string
  code?: (props: { code: string; lang: string | undefined }) => Element
  link?: (props: {
    href: string
    title: string | undefined
    children: Element
  }) => Element
  image?: (props: {
    src: string
    alt: string
    title: string | undefined
  }) => Element
}

const named: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  colon: ":",
  tab: "\t",
  newline: "\n",
  sol: "/",
  bsol: "\\",
}
function decode(text: string) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, name: string) => {
    if (name[0] !== "#")
      return Object.hasOwn(named, name.toLowerCase())
        ? (named[name.toLowerCase()] ?? all)
        : all
    const n = /^#x/i.test(name)
      ? Number.parseInt(name.slice(2), 16)
      : Number(name.slice(1))
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff)
      ? String.fromCodePoint(n)
      : "\ufffd"
  })
}

export function safeHref(value: string): string | undefined {
  const href = decode(value)
  if (!href || href.startsWith("//") || /[\\\s\p{Cc}\p{Cf}]/u.test(href)) return
  if (/^(https?:\/\/|mailto:)/i.test(href)) return href
  if (!/^[^/?#]*:/.test(href)) return href
}

export function Markdown(props: MarkdownProps): Element {
  const parse = createParser()
  const blocks = createMemo(() => parse(props.text))
  return (
    <For each={blocks()}>{(token) => node(token as MarkedToken, props)}</For>
  )
}

// Tokens are immutable for the lifetime of a keyed block.
function node(t: MarkedToken, props: MarkdownProps): Element {
  const children = (tokens: Token[]) =>
    tokens.map((child) => node(child as MarkedToken, props))
  switch (t.type) {
    case "paragraph":
      return <p>{children(t.tokens)}</p>
    case "text":
      return t.tokens ? children(t.tokens) : decode(t.text)
    case "escape":
      return t.text
    case "strong":
      return <strong>{children(t.tokens)}</strong>
    case "em":
      return <em>{children(t.tokens)}</em>
    case "del":
      return <del>{children(t.tokens)}</del>
    case "codespan":
      return <code>{t.text}</code>
    case "br":
      return <br />
    case "hr":
      return <hr />
    case "blockquote":
      return <blockquote>{children(t.tokens)}</blockquote>
    case "heading":
      return (
        // biome-ignore lint/a11y/useSemanticElements: Reply headings use a dynamic level below the page title.
        <div
          role="heading"
          aria-level={Math.min(6, t.depth + 2)}
          data-depth={t.depth}
        >
          {children(t.tokens)}
        </div>
      )
    case "link": {
      const href = safeHref(t.href)
      if (!href) return children(t.tokens)
      const title = t.title ? decode(t.title) : undefined
      return (
        <Show
          keyed
          when={props.link}
          fallback={
            <a
              href={href}
              title={title}
              target="_blank"
              rel="noopener noreferrer"
            >
              {children(t.tokens)}
            </a>
          }
        >
          {(render) => render({ href, title, children: children(t.tokens) })}
        </Show>
      )
    }
    case "image": {
      const alt = decode(t.text)
      const src = safeHref(t.href)
      if (!src) return alt
      return (
        <Show keyed when={props.image} fallback={alt}>
          {(render) =>
            render({ src, alt, title: t.title ? decode(t.title) : undefined })
          }
        </Show>
      )
    }
    case "code":
      return (
        <Show
          keyed
          when={props.code}
          fallback={
            <pre>
              <code>{t.text}</code>
            </pre>
          }
        >
          {(render) =>
            render({ code: t.text, lang: t.lang?.split(/\s/)[0] || undefined })
          }
        </Show>
      )
    case "checkbox":
      return <input type="checkbox" disabled checked={t.checked} />
    case "list":
      return t.ordered ? (
        <ol start={Number(t.start)}>{children(t.items)}</ol>
      ) : (
        <ul>{children(t.items)}</ul>
      )
    case "list_item":
      return <li>{children(t.tokens)}</li>
    case "table":
      return (
        <div data-slot="table">
          <table>
            <thead>
              <tr>
                {t.header.map((c) => (
                  <th scope="col">{children(c.tokens)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((row) => (
                <tr>
                  {row.map((c) => (
                    <td>{children(c.tokens)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    default:
      return null
  }
}
