import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["option", "bubble", "card", "frame"],
      shadow: ["card", "control", "live", "focus"],
      animate: ["shimmer", "turn"],
      ease: ["out-strong"],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
