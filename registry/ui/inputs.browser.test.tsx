import "../../demo.css"
import { render } from "@solidjs/web"
import { flush, type Element as View } from "solid-js"
import { afterEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import Combobox from "./combobox.demo"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "./dialog"
import Menu from "./dropdown-menu.demo"
import Popover from "./popover.demo"
import Resizable from "./resizable.demo"
import Select from "./select.demo"
import Sheet from "./sheet.demo"
import Switch from "./switch.demo"
import Tabs from "./tabs.demo"
import {
  Toast,
  ToastClose,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
} from "./toast"

const host = document.createElement("main")
let dispose: () => void
function mount(view: () => View) {
  document.body.append(host)
  host.style.width = "280px"
  dispose = render(view, host)
  flush()
}
afterEach(() => {
  dispose()
  host.remove()
})
function get(selector: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) throw Error(selector)
  return el
}
const press = userEvent.keyboard.bind(userEvent)
test("Escape closes a portalled menu before the modal and restores focus and scrolling", async () => {
  mount(() => (
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogTitle>Example</DialogTitle>
        <Menu />
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  ))
  const trigger = get("[data-slot=dialog-trigger]")
  const overflow = document.documentElement.style.overflow
  trigger.focus()
  await press("{Enter}")
  const menu = get("[data-slot=dropdown-menu-trigger]")
  await vi.waitFor(() => expect(document.activeElement).toBe(menu))
  expect(getComputedStyle(document.documentElement).overflow).toBe("hidden")
  await press("{Shift>}{Tab}{/Shift}")
  expect(document.activeElement).toBe(get("[data-slot=dialog-close]"))
  await press("{Tab}{Enter}")
  expect(get("[role=menu]")).toBeTruthy()
  await press("{Escape}")
  await vi.waitFor(() =>
    expect(document.querySelector("[role=menu]")).toBeNull(),
  )
  expect(get("[role=dialog]")).toBeTruthy()
  await vi.waitFor(() => expect(document.activeElement).toBe(menu))
  await press("{Escape}")
  await vi.waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(document.documentElement.style.overflow).toBe(overflow)
})
for (const [name, Demo] of [
  ["sheet", Sheet],
  ["popover", Popover],
] as const)
  test(`dispose open ${name}`, async () => {
    const overflow = document.documentElement.style.overflow
    mount(Demo)
    get("main button").focus()
    await press("{Enter}")
    expect(get("[role=dialog]")).toBeTruthy()
    dispose()
    dispose = () => {}
    await vi.waitFor(() =>
      expect(document.querySelector("[role=dialog]")).toBeNull(),
    )
    expect(document.documentElement.style.overflow).toBe(overflow)
  })
test("tabs, switch and panel resize with the keyboard", async () => {
  mount(() => (
    <>
      <Tabs />
      <Switch />
      <Resizable />
    </>
  ))
  get("[role=tab]").focus()
  await press("{ArrowRight}")
  expect(get("[role=tab][aria-selected=true]").textContent).toBe("Tests")
  get("main input").focus()
  await press(" ")
  expect(get("main input").matches(":checked")).toBe(true)
  const panel = get("[data-slot=resizable-panel]")
  const width = panel.offsetWidth
  get("[role=separator]").focus()
  await press("{ArrowRight}")
  expect(panel.offsetWidth).toBeGreaterThan(width)
})
test("select and combobox expose options and ignore composing Enter", async () => {
  mount(() => (
    <>
      <Select />
      <Combobox />
    </>
  ))
  get("[data-slot=select-trigger]").focus()
  await press("{ArrowDown}")
  expect(document.querySelectorAll("[role=option]")).toHaveLength(2)
  await press("{Enter}")
  expect(get("[data-slot=select-trigger]").textContent).toContain("README")
  const field = get("[data-slot=combobox-input]")
  field.focus()
  await press("{ArrowDown}")
  field.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      key: "Enter",
      isComposing: true,
    }),
  )
  flush()
  expect(field.getAttribute("aria-expanded")).toBe("true")
  await press("{Enter}")
  expect(field.getAttribute("aria-expanded")).toBe("false")
})
test("toast announces, pauses on hover and focus and closes with Escape", async () => {
  mount(() => (
    <ToastProvider duration={1000}>
      <ToastViewport />
    </ToastProvider>
  ))
  const paused = vi.fn()
  const id = toast.show((t) => (
    <Toast toastId={t.toastId} onPause={paused}>
      <ToastTitle>Saved</ToastTitle>
      <ToastClose>Close</ToastClose>
    </Toast>
  ))
  try {
    flush()
    const el = get("[role=status]")
    expect(el.getAttribute("aria-live")).toBe("polite")
    await userEvent.hover(el)
    await vi.waitFor(() => expect(paused).toHaveBeenCalled())
    el.focus()
    await userEvent.unhover(el)
    await new Promise((r) => setTimeout(r, 1100))
    expect(el.isConnected).toBe(true)
    await press("{Escape}")
    await vi.waitFor(() => expect(el.isConnected).toBe(false))
  } finally {
    toast.dismiss(id)
  }
})
