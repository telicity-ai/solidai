import {
  Switch,
  SwitchControl,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
} from "~/registry/ui/switch"
export default function Example() {
  return (
    <Switch>
      <SwitchInput />
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <SwitchLabel>Follow replies</SwitchLabel>
    </Switch>
  )
}
