Show a clock while work is active.

```tsx
const now = createNow(() => true)
```

Pass a boolean accessor. Read the returned timestamp in milliseconds.

Accessibility — Avoid announcing every tick.
