import { Tooltip, TooltipContent, TooltipTrigger } from "~/registry/ui/tooltip"

export default function Example() {
  return (
    <Tooltip>
      <TooltipTrigger>Details</TooltipTrigger>
      <TooltipContent>View sample changes</TooltipContent>
    </Tooltip>
  )
}
