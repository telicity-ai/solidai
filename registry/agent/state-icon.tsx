import type { ComponentProps } from "@solidjs/web"
import type { StepState } from "@solidual/core"
import type { ClassValue } from "clsx"
import {
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleStop,
  CircleX,
  LoaderCircle,
} from "lucide"
import { omit } from "solid-js"
import { cn } from "~/registry/lib/cn"
import { Icon } from "~/registry/ui/icon"

const icons = {
  queued: CircleDashed,
  running: LoaderCircle,
  waiting: CirclePause,
  done: CircleCheck,
  failed: CircleX,
  stopped: CircleStop,
}
export function StateIcon(
  props: Omit<ComponentProps<typeof Icon>, "icon"> & { state: StepState },
) {
  return (
    <Icon
      data-slot="state-icon"
      data-state={props.state}
      icon={icons[props.state]}
      class={cn(
        "text-muted-foreground data-[state=running]:motion-safe:animate-turn data-[state=waiting]:text-waiting data-[state=failed]:text-failure data-[state=queued]:text-queued",
        props.class as ClassValue,
      )}
      {...omit(props, "state", "class")}
    />
  )
}
