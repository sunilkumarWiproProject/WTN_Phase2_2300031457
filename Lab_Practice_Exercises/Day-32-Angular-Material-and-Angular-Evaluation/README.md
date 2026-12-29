# DAY-32 Angular Material and Angular Evaluation

Student Management Dashboard built with Angular 22 and Angular Material. It talks to a REST API (json-server) for full CRUD on students.

## Exercises covered

| Exercise | What was done |
|---|---|
| 1 | Installed Angular Material (`ng add @angular/material`) |
| 2 | Used MatToolbar, MatSidenav, MatTable, MatPaginator, MatSort, MatFormField, MatInput, MatButton, MatDialog |
| 3 | Built the Student Management Dashboard (summary cards plus student list) |
| 4 | Integrated all CRUD REST APIs (GET, POST, PUT, DELETE) |
| 5 | Completed the Angular mini-project |

## Features

- Top toolbar and collapsible side navigation (Dashboard, Students)
- Dashboard cards: total students, number of courses, average age
- Student table with sorting, search filter and pagination (5, 10, 25 per page)
- Add and edit students in a dialog with form validation
- Delete with confirmation
- Snackbar messages for success and failure, and an error notice when the API is unreachable

## Project structure

```
student-dashboard/
  db.json                      # json-server data
  src/app/
    app.ts / app.html          # toolbar + sidenav layout
    dashboard/                 # summary cards
    student-list/              # table, paginator, sort, search
    student-dialog/            # add/edit dialog form
    student.service.ts         # CRUD HTTP calls
    student.model.ts           # Student interface
```

## REST API

Base URL: `http://localhost:3000/students`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/students` | List students |
| GET | `/students/:id` | Get one student |
| POST | `/students` | Create a student |
| PUT | `/students/:id` | Update a student |
| DELETE | `/students/:id` | Delete a student |

## Run locally

Requires Node.js and npm.

```bash
cd student-dashboard
npm install
npm run api      # terminal 1: REST API on http://localhost:3000
npm start        # terminal 2: app on http://localhost:4200
```

If port 4200 is busy, use `npx ng serve --port 4300`.

## Screenshots

### Dashboard
![Dashboard](screenshots/Dasboard.png)

### Students list
![Students list](screenshots/Studentdashboard.png)

### API server response
![API server](screenshots/APIServer.png)
