# Day 29 - Angular Services and Dependency Injection

Angular 22 app that manages a list of students through a `StudentService`.

## Exercises

1. **Create StudentService:** `src/app/student.service.ts`, registered with `@Injectable({ providedIn: 'root' })`.
2. **Move student data to the service:** the student list lives in `StudentService`, not in the component.
3. **Inject StudentService into StudentComponent:** `constructor(private studentService: StudentService) {}` in `src/app/student/student.component.ts`.
4. **Service methods:** `getStudents()`, `getStudentById()`, `addStudent()`, `updateStudent()`, `deleteStudent()`.
5. **Dependency injection:** Angular's root injector creates one shared `StudentService` instance and passes it to any component whose constructor asks for it. The component never calls `new StudentService()`.

## Output

![Student app output](screenshots/Screenshot.png)

## Project structure

```
src/app/
├── student.model.ts          # Student interface
├── student.service.ts        # StudentService with CRUD methods
├── student/
│   ├── student.component.ts  # Injects StudentService
│   └── student.component.html
├── app.ts                    # Root component, renders <app-student />
└── app.html
```

## Run

```bash
npm install
npx ng serve
```

Open http://localhost:4200.
