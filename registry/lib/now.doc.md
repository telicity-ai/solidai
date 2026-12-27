Show a clock while work is active.

```tsx
const now = createNow(() => true)
```

Pass a boolean accessor. Read the returned timestamp in milliseconds. It is undefined on the server and before the first tick. All callers share one timer.

Accessibility: Avoid announcing every tick.
