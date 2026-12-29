# Reference code

This code is not for release. It was written to check that the design works, and each package started from it.

```bash
npm install
npm test     # Type check and 34 tests
```

| File | Moves to | What it checks |
|---|---|---|
| `src/core.ts` | `packages/core` | Types, time and token formatting, sorting |
| `src/ai-sdk.ts`, `src/ai-sdk-steps.ts` | `packages/ai-sdk` | Streaming, the messages that are sent, queueing and stopping, multiple approvals, state mapping |
| `src/tanstack.ts`, `src/tanstack-steps.ts`, `src/clone.ts` | `packages/tanstack-ai` | Streaming, approving and denying with a real `chat()` server, multiple approvals, copying child agents |
| `src/markdown.tsx` | `packages/markdown` | Finished blocks keep their DOM, rendering in parts matches rendering at once, unsafe links and HTML are blocked |
| `src/pattern.tsx` | `registry/lib`, `registry/ui`, `registry/agent` | `cn`, `Icon`, `createNow`, the basic component pattern, Kobalte Collapsible |
| `test/naive.ts` | Not moved | **A wrong example.** The screen looks right, but the model receives an empty list |
| `test/approval.tsx` | Not moved | A small example that only checks the Kobalte Button and conditional classes. The full spec is in `docs/components.md` |

All model responses are fake and the tests run in jsdom. Scrolling, size and server rendering were not checked.
