// Example data
import { Waterfall } from "~/registry/agent/waterfall"
export default function Example() {
  return (
    <Waterfall
      now={100000}
      spans={[
        {
          id: "build",
          title: "Build",
          state: "done",
          startedAt: 0,
          endedAt: 40000,
          cost: 0.31,
          spans: [
            {
              id: "read",
              title: "Read files",
              state: "done",
              startedAt: 0,
              endedAt: 26000,
            },
            {
              id: "edit",
              title: "Edit",
              state: "done",
              startedAt: 26000,
              endedAt: 40000,
              cost: 0.18,
            },
          ],
        },
        { id: "test", title: "Run tests", state: "running", startedAt: 40000 },
      ]}
    />
  )
}
