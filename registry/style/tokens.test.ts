import { expect, test } from "vitest"
import { cn } from "../lib/cn"
import theme from "./theme.meta.json"
import tokens from "./tokens.meta.json"

test("tokens are additive in both modes", () => {
  for (const mode of ["light", "dark"] as const) {
    expect(
      Object.keys(tokens.cssVars[mode]).filter(
        (name) => name in theme.cssVars[mode],
      ),
    ).toEqual([])
    expect(Object.keys(tokens.cssVars[mode]).sort()).toEqual(
      Object.keys(tokens.cssVars.light).sort(),
    )
    expect(Object.keys(theme.cssVars[mode]).sort()).toEqual(
      Object.keys(theme.cssVars.light).sort(),
    )
  }
})
test("custom utilities yield to caller classes", () => {
  for (const [custom, override] of [
    ["rounded-card", "rounded-none"],
    ["shadow-live", "shadow-none"],
    ["animate-turn", "animate-none"],
    ["ease-out-strong", "ease-linear"],
    ["text-waiting", "text-foreground"],
    ["bg-failure-tint", "bg-card"],
  ] as const)
    expect(cn(custom, override)).toBe(override)
})
