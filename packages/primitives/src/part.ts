import { type ComponentProps, dynamic, type ValidComponent } from "@solidjs/web"
import type { Component } from "solid-js"

export type Part<T extends ValidComponent> = ComponentProps<T> & {
  as?: ValidComponent
}

export function tag<T extends ValidComponent>(
  props: { as?: ValidComponent },
  fallback: T,
) {
  return dynamic(() => props.as ?? fallback) as Component<ComponentProps<T>>
}
