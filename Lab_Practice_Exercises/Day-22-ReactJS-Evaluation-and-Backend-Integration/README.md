# Student Management (React + Spring Boot)

React (Vite, Axios) frontend consuming a Spring Boot REST API (JPA, H2 file database).

## Run

Requires JDK 17+, Maven, Node 18+.

```
# terminal 1
cd backend
mvn spring-boot:run        # http://localhost:8081 (8080 is often taken by Jenkins/Tomcat)

# terminal 2
cd frontend
npm install
npm run dev                # http://localhost:5173 (or next free port)
```

## API

| Method | URL | Purpose |
|---|---|---|
| POST | /api/students | Register |
| GET | /api/students | List |
| GET | /api/students/search?keyword=x | Search name/email/course |
| GET | /api/students/{id} | Get one |
| PUT | /api/students/{id} | Update |
| DELETE | /api/students/{id} | Delete |

Errors return `{ "message": "..." }` with 400 (validation), 404, or 409 (duplicate email).

## Features

- Registration and update share one validated form.
- Student list with Edit and Delete (confirmation prompt).
- Debounced search.
- Loading indicator, error banner (including "backend unreachable"), success banner, disabled button while saving.

## Screenshots

![Student list](screenshots/student-list.png)

## Submission checklist

- [x] Push to a GitHub repository
- [x] Screenshot: student list
- [ ] Screenshots: register, update, delete, search, loading/error state
- [ ] API demo: stop the backend to show the error message, restart to show data loading
