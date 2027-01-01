import "./tokens.css"
import "./site.css"
import { Markdown } from "@solidai/markdown"
import { createRouter } from "@solidjs/router"
import { Moon, Search, Smartphone, Sun, X } from "lucide"
import {
  createSignal,
  type Element,
  Errored,
  For,
  onSettled,
  Show,
  untrack,
} from "solid-js"
import { CodeBlock, CodeBlockCopyButton } from "~/registry/agent/code-block"
import { Button } from "~/registry/ui/button"
import { Icon } from "~/registry/ui/icon"
import { docs, entries, notice, questions } from "../generated/content.json"
import { HomeDemo, States } from "./home-demo"

// Pages are folders on a static host, so a final slash saves a redirect.
const base = import.meta.env.BASE_URL
const to = (path: string) => base + path.slice(1) + (path === "/" ? "" : "/")
type Entry = (typeof entries)[number]
const demos = import.meta.glob<() => Element>(
  "../../../registry/**/*.demo.tsx",
  { eager: true, import: "default" },
)
const sections = Array.from(new Set(entries.map((e) => e.section)))
const groups: Record<string, string> = {
  agent: "Agent UI",
  ui: "Primitives",
  lib: "Utilities",
  blocks: "Blocks",
}
const label = (name: string) => name[0]?.toUpperCase() + name.slice(1)

function Header(props: { path: string }) {
  let dialog!: HTMLDialogElement
  const [query, setQuery] = createSignal("")
  const matches = () =>
    entries.filter((e) =>
      (e.title + " " + e.name + " " + e.lede + " " + e.description)
        .toLowerCase()
        .includes(query().trim().toLowerCase()),
    )
  function open() {
    setQuery("")
    dialog.showModal()
    dialog.querySelector("input")?.focus()
  }
  onSettled(() => {
    function key(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault()
        open()
      }
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  })
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark")
    try {
      localStorage.setItem("theme", dark ? "dark" : "light")
    } catch {}
  }
  return (
    <header>
      <div class="w">
        <a class="logo" href={to("/")}>
          solidai
        </a>
        <nav aria-label="Main">
          {["docs", ...sections].map((section) => (
            <a
              href={to("/" + section)}
              aria-current={
                props.path.startsWith("/" + section) ? "page" : undefined
              }
            >
              {label(section)}
            </a>
          ))}
        </nav>
        <button
          type="button"
          class="find"
          aria-label="Search components ⌘ K"
          onClick={open}
        >
          <Icon icon={Search} />
          <span>Search components</span>
          <kbd>⌘ K</kbd>
        </button>
        <Button size="icon" aria-label="Toggle theme" onClick={toggle}>
          <Icon icon={Moon} class="moon" />
          <Icon icon={Sun} class="sun" />
        </Button>
      </div>
      <dialog ref={dialog} aria-label="Search components">
        <div class="row">
          <input
            aria-label="Filter components"
            placeholder="Search components"
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.isComposing)
                dialog.querySelector("a")?.click()
            }}
          />
          <Button size="icon" aria-label="Close" onClick={() => dialog.close()}>
            <Icon icon={X} />
          </Button>
        </div>
        <For each={matches()} fallback={<p>No results</p>}>
          {(e) => <a href={to(e.path)}>{e.title}</a>}
        </For>
      </dialog>
    </header>
  )
}

function Command(props: { code: string }) {
  return (
    <div class="cmd">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The command scrolls on narrow screens. */}
      <code tabindex="0">{props.code}</code>
      <CodeBlockCopyButton code={props.code} copyLabel="Copy command" />
    </div>
  )
}
function Home() {
  const example = entries.find((e) => e.name === "code-block")
  return (
    <>
      <div class="w hero">
        <h1>Agent UI components for Solid 2</h1>
        <p class="lede">
          Copy the source into your project and change anything.
        </p>
        <div class="row">
          <a class="btn lg" href={to("/docs")}>
            Get started
          </a>
          <a class="btn o lg" href={to("/components")}>
            Browse components
          </a>
        </div>
      </div>
      <HomeDemo />
      <section class="p w inst" style={{ "align-items": "start" }}>
        <h2>Every step reads the same way</h2>
        <States />
      </section>
      <Show when={example}>
        {(entry) => (
          <section class="p wall">
            <div class="w inst">
              <div>
                <h2>It lands as your code</h2>
                <p class="lede my-5">
                  One command adds the file. Your coding agent can run it too.
                </p>
                <Command code={entry().command} />
                <p class="mut ui mt-4">{notice}</p>
              </div>
              <CodeBlock title="Example.tsx" code={entry().demo} />
            </div>
          </section>
        )}
      </Show>
      {sections.map((section) => (
        <section class="p w">
          <h2 class="mb-7">
            {entries.filter((e) => e.section === section).length} {section}
          </h2>
          <ul class="names">
            {categories(section).map((group) => (
              <li>
                <h3>{groups[group] ?? label(group)}</h3>
                <p>
                  {entries
                    .filter((e) => e.section === section && e.group === group)
                    .map((e) => (
                      <a href={to(e.path)}>{e.title}</a>
                    ))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
function Docs() {
  return (
    <div class="shell">
      <aside class="side" aria-label="Docs">
        <div>
          <p>Getting started</p>
          <a href={to("/docs")} aria-current="page">
            Installation
          </a>
        </div>
        <div>
          <p>Reference</p>
          {docs
            .slice(2)
            .filter((d) => !d.title.includes(" / "))
            .map((d) => (
              <a href={"#" + d.id}>{d.title}</a>
            ))}
        </div>
      </aside>
      <article>
        <h1>Installation</h1>
        <p class="lede">
          You need a Solid 2 project with Tailwind CSS. The shadcn CLI does the
          rest.
        </p>
        {docs.map((d) => (
          <section>
            <h2 id={d.id}>{d.title}</h2>
            {d.text && <p class="mut mb-4">{d.text}</p>}
            {d.id === "questions" &&
              questions.map(([question, answer]) => (
                <>
                  <h3>{question}</h3>
                  <p class="mut mb-4">{answer}</p>
                </>
              ))}
            {d.code &&
              (d.lang === "sh" && !d.code.includes("\n") ? (
                <Command code={d.code} />
              ) : (
                <CodeBlock
                  title={d.title.split(" / ")[1] ?? "components.json"}
                  code={d.code}
                  lang={d.lang}
                />
              ))}
          </section>
        ))}
      </article>
    </div>
  )
}
function Demo(props: { entry: Entry }) {
  return (
    <Errored
      fallback={(_error, reset) => (
        <Button onClick={reset}>Retry example</Button>
      )}
    >
      {untrack(() => {
        const Example = demos["../../../" + props.entry.file]
        if (!Example) throw Error(props.entry.file)
        return <Example />
      })}
    </Errored>
  )
}
function Prose(props: { text: string }) {
  return (
    <div class="prose">
      <Markdown
        text={props.text}
        code={(p) => <CodeBlock code={p.code} lang={p.lang} />}
      />
    </div>
  )
}
function categories(section: string) {
  return [
    ...new Set(
      entries.filter((e) => e.section === section).map((e) => e.group),
    ),
  ].sort((a, b) => Number(a === "lib") - Number(b === "lib"))
}
// A block brings its own frame.
const sample = (section: string) =>
  section === "blocks" ? "sample ui" : "sample card ui"
function Gallery(props: { section: string }) {
  const [filter, setFilter] = createSignal("")
  return (
    <div>
      <h1>{label(props.section)}</h1>
      <Show
        when={categories(props.section).length > 1}
        fallback={<div class="mt-8" />}
      >
        <fieldset class="seg mt-5 mb-8" aria-label="Filter">
          {["", ...categories(props.section)].map((g) => (
            <button
              type="button"
              aria-pressed={filter() === g ? "true" : "false"}
              onClick={() => setFilter(g)}
            >
              {g ? (groups[g] ?? label(g)) : "All"}
            </button>
          ))}
        </fieldset>
      </Show>
      <div class={["gal", { wide: props.section === "blocks" }]}>
        <For
          each={entries.filter(
            (e) =>
              e.section === props.section &&
              (!filter() || e.group === filter()),
          )}
        >
          {(e) => (
            <div class="gi">
              <div class="pv" inert>
                <div class={sample(props.section)}>
                  <Demo entry={e} />
                </div>
              </div>
              <a href={to(e.path)}>{e.title}</a>
              <p>{e.lede}</p>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}
function Detail(props: { entry: Entry }) {
  const [code, setCode] = createSignal(false)
  const [narrow, setNarrow] = createSignal(false)
  const [dark, setDark] = createSignal<boolean>()
  return (
    <article>
      <h1>{props.entry.title}</h1>
      <p class="lede">{props.entry.lede}</p>
      <div class="row mt-6 mb-3">
        <div class="seg">
          {["Preview", "Code"].map((value, i) => (
            <button
              type="button"
              aria-pressed={code() === !!i ? "true" : "false"}
              onClick={() => setCode(!!i)}
            >
              {value}
            </button>
          ))}
        </div>
        <Show when={!code()}>
          <Button
            class="e"
            size="icon"
            aria-label="Narrow preview"
            aria-pressed={narrow() ? "true" : "false"}
            onClick={() => setNarrow((v) => !v)}
          >
            <Icon icon={Smartphone} />
          </Button>
          <Button
            size="icon"
            aria-label="Toggle preview theme"
            onClick={() =>
              setDark(
                (v) =>
                  !(v ?? document.documentElement.classList.contains("dark")),
              )
            }
          >
            <Icon icon={Moon} />
          </Button>
        </Show>
      </div>
      <Show
        when={!code()}
        fallback={
          <CodeBlock
            title={props.entry.name + ".demo.tsx"}
            code={props.entry.demo}
          />
        }
      >
        <div
          class={[
            "stage",
            {
              dark: dark() === true,
              light: dark() === false,
              wide: props.entry.section === "blocks",
            },
          ]}
        >
          <div
            class={sample(props.entry.section)}
            style={{ width: narrow() ? "min(100%, 320px)" : undefined }}
          >
            <Demo entry={props.entry} />
          </div>
        </div>
      </Show>
      <h2>Installation</h2>
      <Command code={props.entry.command} />
      <p class="mut ui mt-3">
        {notice}{" "}
        <a class="underline" href={to("/docs")}>
          Setup instructions
        </a>
      </p>
      <Show when={props.entry.usage}>
        <h2>Usage</h2>
        <Prose text={props.entry.usage} />
      </Show>
      {props.entry.sections.map((part) => (
        <>
          <h2>{part.title}</h2>
          <Prose text={part.body} />
        </>
      ))}
      <Show when={props.entry.parts.length}>
        <h2>Parts and props</h2>
        <table>
          <thead>
            <tr>
              <th>Part</th>
              <th>Props</th>
            </tr>
          </thead>
          <tbody>
            {props.entry.parts.map((row) => (
              <tr>
                <td>{row.part}</td>
                <td>
                  <code>{row.props}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Show>
      <h2>Source</h2>
      {props.entry.sources.map((s) => (
        <details>
          <summary>{s.path}</summary>
          <CodeBlock code={s.code} />
        </details>
      ))}
    </article>
  )
}
function Catalog(props: { section: string; entry?: Entry }) {
  return (
    <div class={["shell", { wide: props.section === "blocks" }]}>
      <aside class="side" aria-label={label(props.section)}>
        {categories(props.section).map((group) => (
          <div>
            <p>{groups[group] ?? label(group)}</p>
            {entries
              .filter((e) => e.section === props.section && e.group === group)
              .map((e) => (
                <a
                  href={to(e.path)}
                  aria-current={props.entry === e ? "page" : undefined}
                >
                  {e.title}
                </a>
              ))}
          </div>
        ))}
      </aside>
      <Show when={props.entry} fallback={<Gallery section={props.section} />}>
        {(e) => <Detail entry={e()} />}
      </Show>
    </div>
  )
}
function route(path: string, Content: () => Element) {
  return {
    path,
    component: () => {
      onSettled(() => {
        if (location.hash)
          document.getElementById(location.hash.slice(1))?.scrollIntoView()
        else if (
          (
            performance.getEntriesByType(
              "navigation",
            )[0] as PerformanceNavigationTiming
          )?.type === "navigate"
        )
          document.querySelector("main")?.focus({ preventScroll: true })
      })
      return (
        <>
          <Header path={path} />
          <main tabindex="-1">
            <Content />
          </main>
          <footer>
            <div class="w">
              <a href={to("/docs")}>Docs</a>
              {sections.map((s) => (
                <a href={to("/" + s)}>{label(s)}</a>
              ))}
              <a
                class="e"
                href={
                  base +
                  (path === "/"
                    ? "index"
                    : path === "*404"
                      ? "404"
                      : path.slice(1)) +
                  ".md"
                }
              >
                Markdown
              </a>
              <a href={`${base}llms.txt`}>llms.txt</a>
              <a href={`${base}r/registry.json`}>Registry</a>
              <a href="https://github.com/telicity-ai/solidai">GitHub</a>
            </div>
          </footer>
        </>
      )
    },
  }
}
// Use document navigations so the browser owns history, focus restoration and scroll.
export default createRouter({
  base,
  explicitLinks: true,
  routes: [
    route("/", Home),
    route("/docs", Docs),
    ...sections.map((section) =>
      route("/" + section, () => <Catalog section={section} />),
    ),
    ...entries.map((entry) =>
      route(entry.path, () => (
        <Catalog section={entry.section} entry={entry} />
      )),
    ),
    route("*404", () => (
      <div class="w hero">
        <h1>Page not found</h1>
        <a href={to("/")}>Back home</a>
      </div>
    )),
  ],
})
