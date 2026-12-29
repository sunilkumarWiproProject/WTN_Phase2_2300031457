# Day-30--Angular-Routing-and-REST-API-Integration

An Angular student portal that uses the Angular Router for navigation and `HttpClient` to read and add student records stored in MySQL through a Spring Boot REST API.

| Folder | Contents |
|---|---|
| `student-app/` | Angular frontend (runs on port 4300) |
| `student-api/` | Spring Boot backend with Spring Data JPA and MySQL (runs on port 8081) |
| `screenshots/` | Output screenshots |

## Exercises

### Exercise 1: Routes
Defined in `student-app/src/app/app.routes.ts`:

| Route | Component | Purpose |
|---|---|---|
| `/home` | `Home` | Welcome page |
| `/students` | `StudentList` | Table of all students |
| `/students/:id` | `StudentDetail` | Details for one student |
| `/add-student` | `AddStudent` | Form to add a student |

`/` redirects to `/home`, and unknown URLs also go to `/home`.

### Exercise 2: RouterLink and RouterOutlet
`app.html` has a navbar built with `routerLink` and `routerLinkActive`, which highlights the current page. Pages render inside `<router-outlet />`.

### Exercise 3: Dynamic routing
The `students/:id` route passes the id to `StudentDetail` through `withComponentInputBinding()`. The student list links to each row with `[routerLink]="['/students', s.id]"`. The detail page reloads when the id in the URL changes.

### Exercise 4: HttpClient with Spring Boot
`provideHttpClient()` is registered in `app.config.ts`. `StudentService` (`student.ts`) calls these endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/students` | All students |
| GET | `/api/students/{id}` | One student, or 404 if it doesn't exist |
| POST | `/api/students` | Add a student (validated) |

CORS is enabled in `StudentController` for `http://localhost:4200` and `http://localhost:4300`.

### Exercise 5: Student records from MySQL
The `Student` JPA entity maps to the `students` table in the `studentdb` database. Hibernate creates the database and table automatically. `/students` displays the rows returned by the API.

### Exercise 6: Loading and error handling
- The list and detail pages show a spinner while the request is running.
- Errors appear in a red message box:
  - "Cannot reach the server" when the backend is down
  - "Student not found." for a 404
  - "Invalid student id." for a non-numeric id
  - The validation message from the backend
- The list page has a Retry button.
- The Add Student form validates required fields and the email format. Save stays disabled until the form is valid and while a save is in progress.

## Screenshots

The navbar link for the current page is highlighted by `routerLinkActive`.

### Home (`/home`)
![Home](screenshots/home.png)

### Students list from MySQL (`/students`)
![Students](screenshots/students.png)

### Student details, dynamic route (`/students/1`)
![Student details](screenshots/student-details.png)

### Add Student form (`/add-student`)
![Add student](screenshots/add-student.png)

## How to run

Requirements: Node.js, Java 17 or later, Maven and MySQL running on port 3306.

**1. Backend**
```powershell
cd student-api
$env:DB_USER="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```
The API runs at http://localhost:8081/api/students.

**2. Frontend** (in a second terminal)
```powershell
cd student-app
npm install
npx ng serve --port 4300
```
Open http://localhost:4300.
