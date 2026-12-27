// Reference only. Verified in this folder with `npm test`. Port it into the package named in docs/packages.md.
import { createContext, createMemo, For, Match, Show, Switch, useContext, type Accessor, type Element } from "solid-js"
import { marked, type Token, type Tokens } from "marked"

/** Only links a person can safely follow. Everything else becomes plain text. */
export function safeHref(href: string): string | undefined {
  // Browsers ignore control characters and spaces inside a scheme, so remove them before looking at it.
  const clean = href.replace(/[\u0000-\u0020\u007f-\u009f]/g, "")
  if (/^(https?:|mailto:)/i.test(clean)) return clean
  return /^[a-z][a-z\d+.-]*:/i.test(clean) || /^[\\/]{2}/.test(clean) ? undefined : clean || undefined
}

export interface MarkdownProps {
  text: string
  /** Replaces the default <pre><code>, for example with Code Block. */
  code?: (props: { code: string; lang: string | undefined }) => Element
}

// A link definition can arrive long after the paragraph that uses it, and that paragraph's source does not change.
const Definitions = createContext<Accessor<string>>()

/** Append-only text keeps finished blocks at the same index, so their DOM is never rebuilt. */
export function Markdown(props: MarkdownProps) {
  const lexed = createMemo(() => marked.lexer(props.text))
  const blocks = () => lexed().filter((t) => t.type !== "space" && t.type !== "html" && t.type !== "def")
  const definitions = createMemo(() => JSON.stringify(lexed().links))
  return <Definitions value={definitions}><Nodes tokens={blocks()} code={props.code} /></Definitions>
}

function Nodes(props: { tokens: Token[]; code?: MarkdownProps["code"] }) {
  const definitions = useContext(Definitions)
  return (
    <For each={props.tokens} keyed={false}>
      {(item) => {
        // The lexer returns new objects every time. Compare the source text instead.
        const entry = createMemo(() => ({ token: item(), definitions: definitions() }), {
          equals: (a, b) => a.token.type === b.token.type && a.token.raw === b.token.raw && a.definitions === b.definitions,
        })
        return <Node token={entry().token} code={props.code} />
      }}
    </For>
  )
}

function Node(props: { token: Token; code?: MarkdownProps["code"] }) {
  const as = <T extends Token>() => props.token as T
  const inner = () => <Nodes tokens={(props.token as Tokens.Generic).tokens ?? []} code={props.code} />
  const is = (type: string) => props.token.type === type
  const plain = () => (props.token as Tokens.Text).text
  return (
    // Raw html never reaches the page: it falls through to nothing.
    <Switch>
      <Match when={is("paragraph")}><p>{inner()}</p></Match>
      <Match when={is("text") || is("escape")}>
        <Show when={(props.token as Tokens.Text).tokens} fallback={decode(plain())}>{inner()}</Show>
      </Match>
      <Match when={is("strong")}><strong>{inner()}</strong></Match>
      <Match when={is("em")}><em>{inner()}</em></Match>
      <Match when={is("del")}><del>{inner()}</del></Match>
      <Match when={is("codespan")}><code>{plain()}</code></Match>
      <Match when={is("br")}><br /></Match>
      <Match when={is("hr")}><hr /></Match>
      <Match when={is("blockquote")}><blockquote>{inner()}</blockquote></Match>
      <Match when={is("heading")}>
        {/* Replies sit inside a page that already has its own h1 and h2. */}
        <div role="heading" aria-level={Math.min(6, as<Tokens.Heading>().depth + 2)} data-depth={as<Tokens.Heading>().depth}>{inner()}</div>
      </Match>
      <Match when={is("link")}>
        <Show when={safeHref(decode(as<Tokens.Link>().href))} fallback={inner()}>
          {(href) => <a href={href()} target="_blank" rel="noopener noreferrer">{inner()}</a>}
        </Show>
      </Match>
      <Match when={is("image")}>{plain()}</Match>
      <Match when={is("code")}>
        <Show when={props.code} fallback={<pre><code>{plain()}</code></pre>}>
          {(render) => render()({ get code() { return plain() }, get lang() { return as<Tokens.Code>().lang?.split(/\s/)[0] || undefined } })}
        </Show>
      </Match>
      <Match when={is("list") && as<Tokens.List>().ordered}><ol start={Number(as<Tokens.List>().start) || 1}><Items list={as<Tokens.List>()} code={props.code} /></ol></Match>
      <Match when={is("list")}><ul><Items list={as<Tokens.List>()} code={props.code} /></ul></Match>
      <Match when={is("table")}>
        <div data-slot="table"><table>
          <thead><tr><For each={as<Tokens.Table>().header} keyed={false}>{(c) => <th scope="col"><Nodes tokens={c().tokens} /></th>}</For></tr></thead>
          <tbody><For each={as<Tokens.Table>().rows} keyed={false}>{(r) => <tr><For each={r()} keyed={false}>{(c) => <td><Nodes tokens={c().tokens} /></td>}</For></tr>}</For></tbody>
        </table></div>
      </Match>
    </Switch>
  )
}

function Items(props: { list: Tokens.List; code?: MarkdownProps["code"] }) {
  return (
    <For each={props.list.items} keyed={false}>
      {(item) => <li><Nodes tokens={item().tokens.filter((t) => t.type !== "space")} code={props.code} /></li>}
    </For>
  )
}

// marked leaves entities such as &amp; in text tokens. Decode the common ones without touching innerHTML.
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" }
const decode = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (all, name: string) => {
    if (name[0] !== "#") return NAMED[name.toLowerCase()] ?? all
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1))
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all
  })
