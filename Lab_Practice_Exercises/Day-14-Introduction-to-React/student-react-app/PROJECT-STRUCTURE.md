# Project structure (Exercise 3)

| Item | Purpose |
|------|---------|
| `package.json` | Project metadata, dependencies (`react`, `react-dom`, `vite`) and scripts (`npm run dev`, `build`, `preview`, `lint`). |
| `index.html` | Single HTML page. Has `<div id="root">` and loads `/src/main.jsx`. Vite serves it from the project root. |
| `public/` | Static files copied as-is (favicon, icons). Referenced by absolute URL, e.g. `/icons.svg`. |
| `src/` | Application source code: components, CSS, images. Processed and bundled by Vite. |
| `src/main.jsx` | Entry point. `createRoot(...).render(<App />)` mounts React into `#root`. |
| `src/App.jsx` | Root component. Other components are composed here (now renders `Welcome`). |
| `src/components/Welcome.jsx` | Exercise 4: reusable component that receives student info as props. |

Run: `npm install`, then `npm run dev`, and open http://localhost:5173
