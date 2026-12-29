# Day 31: Angular Forms (Student Registration)

A student registration app built two ways in Angular (template-driven and reactive), with client-side validation, validation messages, and submission to a Spring Boot REST API.

| Exercise | Topic | Implementation |
|---|---|---|
| 1 | Template-driven form | [`template-form.component.ts`](angular-app/src/app/template-form.component.ts) |
| 2 | Reactive form | [`reactive-form.component.ts`](angular-app/src/app/reactive-form.component.ts) |
| 3 | Validations: required, minLength, email, pattern, min/max | Both form components |
| 4 | Validation messages | Both form components |
| 5 | Submit to Spring Boot REST API | [`student.service.ts`](angular-app/src/app/student.service.ts) and [`StudentController.java`](springboot-api/src/main/java/com/example/student/StudentController.java) |

## Tech stack

- **Frontend:** Angular 17 (standalone components), `FormsModule`, `ReactiveFormsModule`, `HttpClient`
- **Backend:** Spring Boot 3.2.5, Java 17, Spring Web, Jakarta Bean Validation

## Project structure

```
├── angular-app/
│   └── src/app/
│       ├── app.component.ts             # Tabs to switch between the two forms
│       ├── template-form.component.ts   # Exercise 1 (+ 3, 4, 5)
│       ├── reactive-form.component.ts   # Exercise 2 (+ 3, 4, 5)
│       ├── student.service.ts           # Exercise 5: HTTP POST to the API
│       └── student.model.ts
├── springboot-api/
│   └── src/main/java/com/example/student/
│       ├── StudentApiApplication.java
│       ├── StudentController.java       # POST/GET /api/students, CORS, error handler
│       └── Student.java                 # Server-side validation annotations
├── screenshots/
└── start.bat                            # Starts both apps on Windows
```

## Validation rules

The same rules are applied in both Angular forms and again on the server.

| Field | Rule | Template-driven | Reactive | Message |
|---|---|---|---|---|
| Name | Required | `required` | `Validators.required` | Name is required. |
| Name | MinLength 3 | `minlength="3"` | `Validators.minLength(3)` | Name must be at least 3 characters. |
| Email | Required, Email | `required email` | `Validators.required, Validators.email` | Enter a valid email address. |
| Phone | Required, Pattern (10 digits) | `pattern="^[0-9]{10}$"` | `Validators.pattern(/^[0-9]{10}$/)` | Phone must be exactly 10 digits. |
| Age | Required, Min 18, Max 60 | `min="18" max="60"` | `Validators.min(18), Validators.max(60)` | Age must be at least 18 / at most 60. |
| Course | Required | `required` | `Validators.required` | Please select a course. |

Messages appear once a field is touched or the form is submitted. Invalid fields get a red border, and the Register button stays disabled until the whole form is valid.

## REST API

Base URL: `http://localhost:8090/api/students`

| Method | Description | Response |
|---|---|---|
| `POST` | Register a student (JSON body) | `201 Created` with the saved student and its `id` |
| `POST` (invalid data) | Server-side validation fails | `400 Bad Request` with `{"message": "..."}` |
| `GET` | List all registered students | `200 OK` with a JSON array |

Example request:

```json
{ "name": "Ravi Kumar", "email": "ravi@x.com", "phone": "9123456780", "age": 22, "course": "Mechanical" }
```

Students are stored in memory, so the list is cleared when the API restarts.

## Screenshots

### Exercise 1: Template-driven form
![Template-driven form](screenshots/01-template-empty.png)

### Exercises 3 and 4: Validation messages (template-driven)
![Template-driven validation errors](screenshots/02-template-validation-errors.png)

### Valid form, Register enabled
![Template-driven valid form](screenshots/03-template-valid.png)

### Exercise 5: Submitted to Spring Boot
![Template-driven submit success](screenshots/04-template-submit-success.png)

### Exercise 2: Reactive form
![Reactive form](screenshots/05-reactive-empty.png)

### Exercises 3 and 4: Validation messages (reactive)
![Reactive validation errors](screenshots/06-reactive-validation-errors.png)

### Exercise 5: Submitted to Spring Boot (reactive)
![Reactive submit success](screenshots/07-reactive-submit-success.png)

### Data stored by the Spring Boot API
![GET /api/students](screenshots/08-springboot-api-get-students.png)

### Manual testing
![Manual test: template-driven validation](Screenshot.png)

![Manual test: reactive form](Screenshot1.png)

## How to run

Requirements: Node.js 18+, JDK 17+, Maven 3.9+.

1. Start the API:
   ```
   cd springboot-api
   mvn spring-boot:run
   ```
2. Start the Angular app:
   ```
   cd angular-app
   npm install
   npm start
   ```
3. Open http://localhost:4201

On Windows you can double-click `start.bat` to start both. It uses the JDK and Maven paths of the original machine, so edit them if yours differ.

The app uses ports **4201** (Angular) and **8090** (API) to avoid clashing with other projects on the default ports. To change them, edit `angular-app/angular.json`, `springboot-api/src/main/resources/application.properties`, and the URL in `student.service.ts`.
