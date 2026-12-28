# Exercise 4: Normal components vs HOCs vs Render Props

| Aspect | Normal component | Higher Order Component | Render Props |
|---|---|---|---|
| What it is | A function that returns UI from props | A function that takes a component and returns a new component | A component that takes a function prop and calls it to produce UI |
| Example here | `StudentList` | `withLogger(StudentList)` | `<MouseTracker render={...} />` |
| Reuses | UI | Behavior (logging), applied at definition time | Behavior (mouse position), applied at the usage site |
| Where reuse is wired | Imported and rendered | When the component is exported or wrapped | Inline in JSX |
| Data flow | Props in, UI out | Injected or intercepted props, often implicit | Explicit: arguments of the render function |
| Drawbacks | Cannot share logic without copying it | Prop name collisions, wrapper nesting, harder to trace, needs `displayName` for debugging | Callback nesting in JSX, new function on each render |
| Best for | Presentational UI | Cross-cutting concerns (logging, auth, theming) applied to many components | Letting each caller choose how shared state is displayed |

## Summary

- Use a normal component when there is no logic to share.
- Use a HOC when the same behavior wraps many components and callers need not customize the output. `withLogger` fits this.
- Use render props when the shared logic is the same but each caller renders it differently. `MouseTracker` fits this.
- In modern React, custom hooks (for example `useMousePosition`) cover most cases that HOCs and render props handled before.
