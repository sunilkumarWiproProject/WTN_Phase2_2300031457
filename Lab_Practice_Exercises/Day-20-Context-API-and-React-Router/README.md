# Day-20-Context-API-and-React-Router

A React app (Vite) that demonstrates React Router navigation, the Context API, a user authentication context, and protected routes.

## Exercises

| # | Exercise | Implementation |
|---|----------|----------------|
| 1 | Create an application with Home, Student, Courses, About | `src/pages/Home.jsx`, `Student.jsx`, `Courses.jsx`, `About.jsx` |
| 2 | Implement navigation using React Router | `BrowserRouter` in `src/main.jsx`, routes in `src/App.jsx`, `NavLink` menu in `src/components/Navbar.jsx` |
| 3 | Implement Context API | `src/context/CourseContext.jsx` shares the course list and enrollments through `useCourses()` |
| 4 | Create a user authentication context | `src/context/AuthContext.jsx` provides `user`, `isAuthenticated`, `login`, `logout` through `useAuth()` |
| 5 | Implement protected routes for the Student Dashboard | `src/components/ProtectedRoute.jsx` wraps `/student` and redirects to `/login` when logged out |

## Project structure

```
src/
├── components/
│   ├── Navbar.jsx
│   └── ProtectedRoute.jsx
├── context/
│   ├── AuthContext.jsx
│   └── CourseContext.jsx
├── pages/
│   ├── Home.jsx
│   ├── Student.jsx
│   ├── Courses.jsx
│   ├── About.jsx
│   ├── Login.jsx
│   └── NotFound.jsx
├── App.jsx
├── main.jsx
└── index.css
```

## Routes

| Path | Page | Access |
|------|------|--------|
| `/` | Home | Public |
| `/courses` | Courses | Public (enrolling requires login) |
| `/about` | About | Public |
| `/login` | Login | Public |
| `/student` | Student Dashboard | Protected |
| `*` | 404 Not Found | Public |

## How it works

- **Authentication:** `AuthContext` checks the login against a demo account and saves the user in `localStorage`, so a refresh keeps you logged in.
- **Protected route:** visiting `/student` while logged out redirects to `/login`. After login you return to the page you were trying to reach.
- **Shared state:** enrolling in a course on the Courses page updates `CourseContext`, and the Student Dashboard shows the enrolled courses with an option to drop them.

## Demo login

```
Username: student
Password: 1234
```

## Run locally

```bash
npm install
npm run dev
```

Then open the URL shown in the terminal (default http://localhost:5173).

## Screenshots

![Screenshot 1](image.png)
![Screenshot 2](<image copy.png>)
![Screenshot 3](<image copy 2.png>)

## Tech stack

- React 18
- React Router DOM 6
- Vite 5
