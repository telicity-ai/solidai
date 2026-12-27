// Behaviour adapted from @shadcn/react 0.3.1, MIT, © 2023 shadcn.
import {
  type Element as Child,
  createContext,
  createSignal,
  omit,
  onSettled,
  useContext,
} from "solid-js"
import { type Part, tag } from "./part.js"

export type MessageScrollerDefaultScrollPosition =
  "start" | "end" | "last-anchor"
export type MessageScrollerScrollAlign = "start" | "end" | "nearest" | "center"
export type MessageScrollerScrollOptions = {
  align?: MessageScrollerScrollAlign
  behavior?: ScrollBehavior
  scrollMargin?: number
}
export type MessageScrollerScrollable = { start: boolean; end: boolean }
export type MessageScrollerVisibilityState = {
  currentAnchorId: string | null
  visibleMessageIds: string[]
}
export type MessageScrollerProviderProps = {
  children?: Child
  autoScroll?: boolean
  defaultScrollPosition?: MessageScrollerDefaultScrollPosition
  scrollEdgeThreshold?: number
  scrollPreviousItemPeek?: number
  scrollMargin?: number
}
type Options = MessageScrollerScrollOptions
function controller(props: MessageScrollerProviderProps) {
  const [pending, setPending] = createSignal(true)
  const [moving, setMoving] = createSignal(false)
  let edges = { start: false, end: false }
  const [scrollable, setScrollable] = createSignal(edges)
  let view: MessageScrollerVisibilityState = {
    currentAnchorId: null,
    visibleMessageIds: [],
  }
  const [visibility, setVisibility] = createSignal(view)
  let observeIds = 0
  let content: HTMLElement, spacer: HTMLElement
  let api: ReturnType<typeof connect> | undefined
  const actions = {
    scrollToStart: (o?: Options) => api?.edge(false, o) ?? false,
    scrollToEnd: (o?: Options) => api?.edge(true, o) ?? false,
    scrollToMessage: (id: string, o?: Options) => api?.jump(id, o) ?? false,
  }
  function connect(v: HTMLElement, preserve: () => boolean) {
    let rows: HTMLElement[] = []
    let reading: HTMLElement | undefined,
      offset = 0,
      last = 0
    let anchor: HTMLElement | undefined,
      following = false,
      initialized = false
    let frame = 0,
      timer = 0
    const margin = () => props.scrollMargin ?? 0
    const peek = () => margin() + (props.scrollPreviousItemPeek ?? 64)
    const top = () => v.getBoundingClientRect().top + v.clientTop
    const y = (row: HTMLElement) =>
      row.getBoundingClientRect().top - top() + v.scrollTop
    const max = () => Math.max(0, v.scrollHeight - v.clientHeight)
    const isAnchor = (r: HTMLElement) => r.dataset.scrollAnchor === "true"
    function firstVisible() {
      const start = top()
      let lo = 0,
        hi = rows.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        const candidate = rows[mid]
        if (candidate && candidate.getBoundingClientRect().bottom <= start)
          lo = mid + 1
        else hi = mid
      }
      return lo
    }
    // Auto-sized rows can resolve after ResizeObserver in WebKit and Firefox.
    // Measure a bounded window ahead of scrolling, then return rows to CSS.
    const kept = new Map<HTMLElement, string>()
    function prepare(lo: number) {
      const near = rows[lo] ?? rows.at(-1)
      if (
        !kept.size &&
        (!near || getComputedStyle(near).contentVisibility !== "auto")
      )
        return
      const range = new Set(rows.slice(Math.max(0, lo - 40), lo + 40))
      for (const [el, old] of kept)
        if (!range.has(el)) {
          if (el.style.contentVisibility === "visible")
            el.style.contentVisibility = old
          kept.delete(el)
        }
      const add = Array.from(range).filter(
        (el) =>
          !kept.has(el) && getComputedStyle(el).contentVisibility === "auto",
      )
      for (const el of add) {
        kept.set(el, el.style.contentVisibility)
        el.style.contentVisibility = "visible"
      }
    }
    function sample() {
      last = v.scrollTop
      const start = top(),
        lo = firstVisible()
      reading = rows[lo]
      if (reading) offset = y(reading)
      const threshold = props.scrollEdgeThreshold ?? 8
      const next = {
        start: last > threshold,
        end: max() - spacer.offsetHeight - last > threshold,
      }
      if (next.start !== edges.start || next.end !== edges.end) {
        edges = next
        setScrollable(next)
      }
      if (!observeIds) return
      const ids: string[] = []
      for (let i = lo; i < rows.length; i++) {
        const row = rows[i]
        if (!row) break
        const rect = row.getBoundingClientRect()
        if (rect.top >= start + v.clientHeight) break
        if (rect.bottom > start + peek() && row.dataset.messageId)
          ids.push(row.dataset.messageId)
      }
      let current = null
      for (
        let i = Math.min(rows.length - 1, lo + ids.length + 1);
        i >= 0;
        i--
      ) {
        const row = rows[i]
        if (!row) continue
        if (isAnchor(row) && y(row) <= last + peek() + 0.5) {
          current = row.dataset.messageId ?? null
          break
        }
      }
      if (
        current !== view.currentAnchorId ||
        ids.length !== view.visibleMessageIds.length ||
        ids.some((id, i) => view.visibleMessageIds[i] !== id)
      ) {
        view = { currentAnchorId: current, visibleMessageIds: ids }
        setVisibility(view)
      }
    }
    function stop() {
      if (!frame && !timer) return
      cancelAnimationFrame(frame)
      frame = 0
      clearTimeout(timer)
      timer = 0
      setMoving(false)
    }
    let intentFrame = 0
    function clearIntent() {
      cancelAnimationFrame(intentFrame)
      intentFrame = 0
    }
    // Pause until the browser has had a chance to scroll this viewport.
    function intent() {
      if (!following && !anchor && !frame) return
      stop()
      clearIntent()
      intentFrame = requestAnimationFrame(() => {
        intentFrame = requestAnimationFrame(() => {
          intentFrame = 0
          layout()
        })
      })
    }
    function interrupt() {
      clearIntent()
      stop()
      following = false
      anchor = undefined
    }
    function write(target: number) {
      v.scrollTo({ top: target, behavior: "instant" })
      sample()
    }
    function move(target: number, options?: Options) {
      if (frame) stop()
      const from = v.scrollTop
      if (Math.abs(target - from) < 0.5) {
        sample()
        return
      }
      if (timer) clearTimeout(timer)
      else setMoving(true)
      timer = 0
      if (
        options?.behavior === "smooth" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const begin = performance.now()
        function tick(now: number) {
          const t = Math.min(1, Math.max(0, (now - begin) / 180))
          write(from + (target - from) * (1 - (1 - t) ** 3))
          if (t < 1) frame = requestAnimationFrame(tick)
          else {
            frame = 0
            setMoving(false)
            layout()
          }
        }
        frame = requestAnimationFrame(tick)
      } else {
        write(target)
        timer = window.setTimeout(() => {
          timer = 0
          setMoving(false)
        }, 180)
      }
    }
    function space(height: number) {
      const size = Math.max(0, Math.ceil(height))
      if (size === spacer.offsetHeight) return
      spacer.hidden = !size
      spacer.style.height = `${size}px`
      spacer.style.marginTop = size
        ? `${-(parseFloat(getComputedStyle(v).rowGap) || 0)}px`
        : ""
    }
    function edge(end: boolean, o?: Options) {
      clearIntent()
      anchor = undefined
      following = end
      space(0)
      prepare(end ? rows.length : 0)
      move(end ? max() : 0, o)
      return true
    }
    function place(row: HTMLElement, keep: boolean, o?: Options) {
      clearIntent()
      const style = getComputedStyle(content)
      const a = parseFloat(style.paddingTop) || 0,
        b = parseFloat(style.paddingBottom) || 0
      const h = row.getBoundingClientRect().height,
        pos = y(row),
        m = o?.scrollMargin ?? margin()
      const start = pos - a - m,
        end = pos + h + b + m - v.clientHeight
      let target = keep ? start - (props.scrollPreviousItemPeek ?? 64) : start
      if (o?.align === "end") target = end
      if (o?.align === "center") target = (start + end) / 2 - m
      if (o?.align === "nearest")
        target =
          pos < v.scrollTop + a
            ? start
            : pos + h > v.scrollTop + v.clientHeight - b
              ? end
              : v.scrollTop
      const tail = rows.at(-1) ?? row
      const needed =
        target +
        v.clientHeight -
        y(tail) -
        tail.getBoundingClientRect().height -
        b
      space(needed)
      anchor = keep && needed > 0 ? row : undefined
      following = keep && needed <= 0
      move(following ? max() : target, o)
    }
    function jump(id: string, o?: Options) {
      const row = rows.find((r) => r.dataset.messageId === id)
      if (!row) return false
      place(row, false, o)
      return true
    }
    function layout() {
      if (!v.clientHeight) return
      if (!initialized && rows.length) {
        initialized = true
        const mode = props.defaultScrollPosition ?? "end"
        const row = mode === "last-anchor" && rows.findLast(isAnchor)
        if (row && v.scrollHeight - y(row) > v.clientHeight)
          place(row, false, { scrollMargin: peek() })
        else edge(mode !== "start")
        setPending(false)
        return
      }
      if (!rows.length) {
        initialized = false
        setPending(false)
        sample()
        return
      }
      const current = v.scrollTop
      const limit = max()
      // Collapsing a reply clamps scrollTop without any user motion.
      const clamped = current < last && current >= limit - 0.5
      if (current < last && !clamped) interrupt()
      if (frame || intentFrame) return
      if (current !== last && !clamped) prepare(firstVisible())
      if (anchor && content.contains(anchor)) place(anchor, true)
      else if (following && props.autoScroll) {
        if (v.scrollTop !== max()) move(max())
        else sample()
      } else {
        if (reading && content.contains(reading) && preserve()) {
          const delta = y(reading) - offset
          if (Math.abs(delta) >= 0.5) {
            write((clamped ? last : current) + delta)
            return
          }
        }
        sample()
        if (max() - last > 0.5) following = false
      }
    }
    let resizeFrame = 0
    const resize =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            const before = v.scrollTop
            layout()
            // A correction may reveal more auto-sized rows in this delivery.
            // Keep the correction synchronous and defer only the next observation.
            if (before !== v.scrollTop) {
              resize?.unobserve(content)
              cancelAnimationFrame(resizeFrame)
              resizeFrame = requestAnimationFrame(() =>
                resize?.observe(content),
              )
            }
          })
        : undefined
    resize?.observe(v)
    resize?.observe(content)
    function collect() {
      const before = rows
      rows = Array.from(content.children).filter(
        (r): r is HTMLElement => r instanceof HTMLElement && r !== spacer,
      )
      const next = new Set(rows)
      const tail = before.at(-1)
      const added =
        tail && next.has(tail)
          ? rows.slice(rows.indexOf(tail) + 1).find(isAnchor)
          : undefined
      if (added && initialized && v.clientHeight) place(added, true)
      else layout()
    }
    const changes = new MutationObserver(collect)
    changes.observe(content, { childList: true })
    function scroll() {
      if (v.scrollTop === last) return
      if (!v.clientHeight) return
      if (frame) interrupt()
      else if (
        v.scrollTop > last &&
        max() - v.scrollTop <= (props.scrollEdgeThreshold ?? 8)
      )
        following = true
      layout()
    }
    const abort = new AbortController()
    const options = { signal: abort.signal, passive: true }
    v.addEventListener("load", layout, { ...options, capture: true })
    v.addEventListener("scroll", scroll, options)
    v.addEventListener(
      "wheel",
      (e) => {
        if (e.deltaY >= 0 || e.ctrlKey || e.defaultPrevented) return
        for (const child of e.composedPath()) {
          if (child === v) break
          if (
            !(child instanceof HTMLElement) ||
            child.scrollHeight <= child.clientHeight
          )
            continue
          const style = getComputedStyle(child)
          if (
            /auto|scroll/.test(style.overflowY) &&
            (child.scrollTop > 0 || style.overscrollBehaviorY !== "auto")
          )
            return
        }
        // A pending programmatic scroll can swallow the first wheel delta in WebKit.
        if (
          e.cancelable &&
          e.isTrusted &&
          timer &&
          following &&
          v.scrollTop > 0 &&
          e.deltaMode === 0
        ) {
          e.preventDefault()
          intent()
          v.scrollTo({ top: v.scrollTop + e.deltaY, behavior: "instant" })
          layout()
        } else intent()
      },
      { ...options, passive: false },
    )
    v.addEventListener("touchmove", intent, options)
    v.addEventListener(
      "keydown",
      (e) => {
        // Row corrections cancel the browser's smooth scroll, so a long
        // Home or End would stop halfway.
        if (
          (e.key === "Home" || e.key === "End") &&
          e.target === v &&
          !(e.defaultPrevented || e.shiftKey) &&
          !(e.altKey || e.ctrlKey || e.metaKey)
        ) {
          e.preventDefault()
          edge(e.key === "End")
        } else if (
          ["ArrowUp", "PageUp", "Home"].includes(e.key) ||
          (e.key === " " && e.shiftKey)
        )
          intent()
      },
      { signal: abort.signal },
    )
    collect()
    return {
      edge,
      jump,
      sample,
      dispose() {
        cancelAnimationFrame(resizeFrame)
        clearIntent()
        for (const [el, old] of kept)
          if (el.style.contentVisibility === "visible")
            el.style.contentVisibility = old
        abort.abort()
        changes.disconnect()
        resize?.disconnect()
        stop()
      },
    }
  }
  return {
    pending,
    moving,
    scrollable,
    actions: () => actions,
    visibility() {
      onSettled(() => {
        observeIds++
        api?.sample()
        return () => {
          observeIds--
        }
      })
      return visibility
    },
    content: (node: HTMLElement) => {
      content = node
    },
    spacer: (node: HTMLElement) => {
      spacer = node
    },
    mount(v: HTMLElement, preserve: () => boolean) {
      api = connect(v, preserve)
      return () => {
        api?.dispose()
        api = undefined
      }
    },
  }
}
const Context = createContext<ReturnType<typeof controller>>()
export function useMessageScroller() {
  return useContext(Context).actions
}
export function useMessageScrollerScrollable() {
  return useContext(Context).scrollable
}
export function useMessageScrollerVisibility() {
  return useContext(Context).visibility()
}
export function MessageScrollerProvider(props: MessageScrollerProviderProps) {
  return <Context value={controller(props)}>{props.children}</Context>
}
function attributes() {
  const c = useContext(Context)
  return {
    get "data-pending-scroll"() {
      return c.pending() ? "" : undefined
    },
    get "data-autoscrolling"() {
      return c.moving() ? "" : undefined
    },
    get "data-scrollable"() {
      const s = c.scrollable()
      return (
        [s.start && "start", s.end && "end"].filter(Boolean).join(" ") ||
        undefined
      )
    },
  }
}
type Div = Part<"div">
export function MessageScrollerRoot(p: Div) {
  const Tag = tag(p, "div"),
    state = attributes()
  return <Tag data-slot="message-scroller" {...state} {...omit(p, "as")} />
}
export { MessageScrollerRoot as MessageScroller }
export function MessageScrollerViewport(
  p: Div & { preserveScrollOnPrepend?: boolean },
) {
  const c = useContext(Context),
    Tag = tag(p, "div"),
    state = attributes()
  let node!: HTMLDivElement
  onSettled(() => c.mount(node, () => p.preserveScrollOnPrepend ?? true))
  return (
    <Tag
      data-slot="message-scroller-viewport"
      role="region"
      aria-label="Messages"
      tabindex={0}
      {...state}
      {...omit(p, "as", "ref", "preserveScrollOnPrepend")}
      style={
        typeof p.style === "string"
          ? `${p.style};overflow-anchor:none`
          : { ...p.style, "overflow-anchor": "none" }
      }
      ref={[
        (el: HTMLDivElement) => {
          node = el
        },
        p.ref,
      ]}
    />
  )
}
export function MessageScrollerContent(p: Div & { spacerClass?: string }) {
  const c = useContext(Context),
    Tag = tag(p, "div")
  return (
    <>
      <Tag
        data-slot="message-scroller-content"
        role="log"
        aria-relevant="additions"
        {...omit(p, "as", "ref", "children", "spacerClass")}
        ref={[c.content, p.ref]}
      >
        {p.children}
      </Tag>
      <div
        data-message-scroller-spacer=""
        aria-hidden="true"
        hidden
        class={p.spacerClass}
        ref={c.spacer}
      />
    </>
  )
}
export function MessageScrollerItem(
  p: Div & { messageId?: string; scrollAnchor?: boolean },
) {
  const Tag = tag(p, "div")
  return (
    <Tag
      data-slot="message-scroller-item"
      data-message-id={p.messageId}
      data-scroll-anchor={String(!!p.scrollAnchor)}
      {...omit(p, "as", "messageId", "scrollAnchor")}
    />
  )
}
export function MessageScrollerButton(
  p: Part<"button"> & {
    direction?: "start" | "end"
    behavior?: ScrollBehavior
  },
) {
  const c = useContext(Context),
    Tag = tag(p, "button")
  const direction = () => p.direction ?? "end",
    active = () => c.scrollable()[direction()]
  return (
    <Tag
      data-slot="message-scroller-button"
      type="button"
      {...omit(p, "as", "direction", "behavior", "onClick", "children")}
      data-direction={direction()}
      data-active={String(active())}
      inert={!active()}
      tabindex={active() ? p.tabindex : -1}
      onClick={(e) => {
        const handler = p.onClick
        if (typeof handler === "function") handler(e)
        else if (handler) handler[0](handler[1], e)
        if (!active() || e.defaultPrevented) return
        const a = c.actions()
        ;(direction() === "end" ? a.scrollToEnd : a.scrollToStart)({
          behavior: p.behavior ?? "smooth",
        })
      }}
    >
      {p.children ?? `Scroll to ${direction()}`}
    </Tag>
  )
}
