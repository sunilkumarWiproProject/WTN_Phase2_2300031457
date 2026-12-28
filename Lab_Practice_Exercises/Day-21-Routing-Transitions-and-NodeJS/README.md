# Day-21-Routing-Transitions-and-NodeJS

Day 21 exercises on React Router (nested routes, dynamic routes, navigation) and Node.js (http module, core concepts, JSON API).

## Project structure

```
react-routing/        Exercises 1-3 (React + React Router v6 + Vite)
  src/App.jsx           Route definitions and navigation bar
  src/data.js           Sample student data
  src/pages/
    Home.jsx            Home page
    Students.jsx        Parent layout for nested routes (<Outlet />)
    StudentList.jsx     List of students (index route)
    StudentDetail.jsx   Single student page (/students/:id)
    NotFound.jsx        404 page
node-server/          Exercises 4-6 (plain Node.js, no dependencies)
  basic-server.js       Basic http server
  concepts.js           Modules, npm, Buffers, Streams, File system demo
  mathUtils.js          Custom module used by concepts.js
  server.js             Student JSON API
  students.json         Student data read by server.js
```

## Exercises

### Exercise 1: Nested routing
`/students` is a parent route that renders `Students.jsx`. Its child routes render inside that page's `<Outlet />`:
- `/students` shows the student list (index route).
- `/students/:id` shows one student.

### Exercise 2: Dynamic routing using student ID
The route `/students/:id` renders `StudentDetail.jsx`, which reads the ID with `useParams()` and finds the matching student. An unknown ID shows a "No student with ID" message.

### Exercise 3: Navigation between pages
- `NavLink` in the top menu, which highlights the active page.
- `Link` from the student list to each student.
- `useNavigate()` on the "Back to list" button.
- A catch-all `*` route for unknown URLs.

### Exercise 4: Basic Node.js server
`basic-server.js` uses `http.createServer` and replies with plain text on port 3000.

![Basic Node.js server output](image.png)

### Exercise 5: Node.js concepts
`concepts.js` demonstrates each topic:

| Topic | Summary |
|---|---|
| Node modules | Each file is a module. Share code with `module.exports` and load it with `require()`. Modules can be built-in (`fs`, `path`, `http`), your own files (`./mathUtils`), or packages from npm. |
| npm | Node's package manager. `npm init -y` creates `package.json`, `npm install <pkg>` adds a dependency, `npm run <script>` runs a script. |
| Buffers | Fixed-size raw binary data. `Buffer.from("Hello")` gives `<48 65 6c 6c 6f>`. |
| Streams | Process data in chunks instead of loading it all into memory. Types: Readable, Writable, Duplex, Transform. `.pipe()` connects them. |
| File system | The `fs` module reads and writes files, with sync (`readFileSync`), callback (`readFile`) and promise (`fs.promises`) versions. |

### Exercise 6: Student information in JSON
`server.js` reads `students.json` and serves it on port 3001:
- `GET /students` returns all students.
- `GET /students/:id` returns one student, or `404` if not found.

![Student JSON API output](image%20copy.png)

## How to run

Requires [Node.js](https://nodejs.org/).

**React app (Exercises 1-3)**
```bash
cd react-routing
npm install
npm run dev
```
Open http://localhost:5173

**Node.js (Exercises 4-6)**
```bash
cd node-server
node basic-server.js   # Exercise 4: http://localhost:3000
npm run concepts       # Exercise 5: prints output and exits
npm start              # Exercise 6: http://localhost:3001/students
```
