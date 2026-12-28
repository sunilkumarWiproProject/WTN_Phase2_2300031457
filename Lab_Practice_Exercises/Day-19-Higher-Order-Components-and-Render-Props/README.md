# Day-19-Higher-Order-Components-and-Render-Props

A small React + Vite project that demonstrates Higher Order Components (HOCs) and the render props pattern.

## Exercises

| # | Exercise | File |
|---|---|---|
| 1 | Create a Higher Order Component named `withLogger` | [`src/withLogger.jsx`](src/withLogger.jsx) |
| 2 | Wrap `StudentList` and `CourseList` with `withLogger` | [`src/StudentList.jsx`](src/StudentList.jsx), [`src/CourseList.jsx`](src/CourseList.jsx) |
| 3 | Simple render props example | [`src/MouseTracker.jsx`](src/MouseTracker.jsx), used in [`src/App.jsx`](src/App.jsx) |
| 4 | Compare normal components, HOCs and render props | [`COMPARISON.md`](COMPARISON.md) |

### Exercise 1: `withLogger` HOC

`withLogger` takes a component and returns a new component that logs to the browser console when the component mounts, renders (with its props) and unmounts.

```jsx
export default function withLogger(WrappedComponent) {
  const name = WrappedComponent.displayName || WrappedComponent.name || "Component";

  function WithLogger(props) {
    useEffect(() => {
      console.log(`[${name}] mounted`);
      return () => console.log(`[${name}] unmounted`);
    }, []);

    console.log(`[${name}] rendered with props:`, props);
    return <WrappedComponent {...props} />;
  }

  WithLogger.displayName = `withLogger(${name})`;
  return WithLogger;
}
```

### Exercise 2: Wrapping components

```jsx
export default withLogger(StudentList);
export default withLogger(CourseList);
```

### Exercise 3: Render props

`MouseTracker` tracks the mouse position and calls its `render` prop to decide what to display.

```jsx
<MouseTracker
  render={({ x, y }) => <p>Mouse at ({x}, {y})</p>}
/>
```

### Exercise 4: Comparison

| Aspect | Normal component | Higher Order Component | Render Props |
|---|---|---|---|
| What it is | Function that returns UI from props | Function that takes a component and returns a new one | Component that calls a function prop to produce UI |
| Example | `StudentList` | `withLogger(StudentList)` | `<MouseTracker render={...} />` |
| Reuses | UI | Behavior, applied when the component is defined | Behavior, applied where it is used |
| Drawbacks | Cannot share logic without copying | Prop collisions, wrapper nesting, harder to trace | Nested callbacks in JSX |
| Best for | Presentational UI | Cross-cutting concerns (logging, auth) | Callers that render shared state differently |

See [`COMPARISON.md`](COMPARISON.md) for the full write-up.

## Output

![Output](image.png)

Open the browser console (F12) to see the `withLogger` messages, such as `[StudentList] mounted`.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173/.
