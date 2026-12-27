import type { Token, Tokens } from "marked"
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
  return nodes(blocks, props)
}

function nodes(tokens: () => Token[], props: MarkdownProps): Element {
  return (
    <For each={tokens()} keyed={false}>
      {(token) => (
        <Show keyed when={token().type}>
          {(type) => node(type, token, props)}
        </Show>
      )}
    </For>
  )
}

function node(type: string, token: () => Token, props: MarkdownProps): Element {
  const as = <T extends Token>() => token() as T
  const children = () => nodes(() => as<Tokens.Generic>().tokens ?? [], props)
  const text = () => as<Tokens.Text>().text
  const title = () => {
    const value = as<Tokens.Link | Tokens.Image>().title
    return value ? decode(value) : undefined
  }
  switch (type) {
    case "paragraph":
      return <p>{children()}</p>
    case "text":
      return (
        <Show when={as<Tokens.Text>().tokens} fallback={decode(text())}>
          {children()}
        </Show>
      )
    case "escape":
      return <>{text()}</>
    case "strong":
      return <strong>{children()}</strong>
    case "em":
      return <em>{children()}</em>
    case "del":
      return <del>{children()}</del>
    case "codespan":
      return <code>{text()}</code>
    case "br":
      return <br />
    case "hr":
      return <hr />
    case "blockquote":
      return <blockquote>{children()}</blockquote>
    case "heading":
      return (
        // biome-ignore lint/a11y/useSemanticElements: Reply headings use a dynamic level below the page title.
        <div
          role="heading"
          aria-level={Math.min(6, as<Tokens.Heading>().depth + 2)}
          data-depth={as<Tokens.Heading>().depth}
        >
          {children()}
        </div>
      )
    case "link": {
      const href = createMemo(() => safeHref(as<Tokens.Link>().href))
      return (
        <Show when={href()} fallback={children()}>
          {(url) => (
            <Show
              keyed
              when={props.link}
              fallback={
                <a
                  href={url()}
                  title={title()}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children()}
                </a>
              }
            >
              {(Link) => (
                <Link href={url()} title={title()}>
                  {children()}
                </Link>
              )}
            </Show>
          )}
        </Show>
      )
    }
    case "image": {
      const alt = () => decode(text())
      const src = createMemo(() => safeHref(as<Tokens.Image>().href))
      return (
        <Show when={src()} fallback={alt()}>
          {(url) => (
            <Show keyed when={props.image} fallback={alt()}>
              {(Image) => <Image src={url()} alt={alt()} title={title()} />}
            </Show>
          )}
        </Show>
      )
    }
    case "code":
      return (
        <Show
          keyed
          when={props.code}
          fallback={
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Long lines scroll by keyboard.
            <pre tabindex="0">
              <code>{text()}</code>
            </pre>
          }
        >
          {(Code) => (
            <Code
              code={text()}
              lang={as<Tokens.Code>().lang?.split(/\s/)[0] || undefined}
            />
          )}
        </Show>
      )
    case "checkbox":
      return (
        <input
          type="checkbox"
          disabled
          checked={as<Tokens.Checkbox>().checked}
        />
      )
    case "list": {
      const list = () => as<Tokens.List>()
      const items = () => nodes(() => list().items, props)
      return (
        <Show when={list().ordered} fallback={<ul>{items()}</ul>}>
          <ol start={Number(list().start)}>{items()}</ol>
        </Show>
      )
    }
    case "list_item":
      return <li>{children()}</li>
    case "table": {
      const table = () => as<Tokens.Table>()
      return (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Wide tables scroll by keyboard.
        <div data-slot="table" tabindex="0">
          <table>
            <thead>
              <tr>
                <For each={table().header} keyed={false}>
                  {(c) => <th scope="col">{nodes(() => c().tokens, props)}</th>}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={table().rows} keyed={false}>
                {(row) => (
                  <tr>
                    <For each={row()} keyed={false}>
                      {(c) => <td>{nodes(() => c().tokens, props)}</td>}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      )
    }
    default:
      return null
  }
}
