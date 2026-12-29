# Day 27: Angular Lifecycle Methods, Services and Dependency Injection

An Angular app that demonstrates component lifecycle hooks and how a service is shared through dependency injection.

![Student app](docs/screenshot.png)

## Features

### Lifecycle methods (`src/app/student-detail.ts`)
`StudentDetail` implements and logs all eight hooks to the browser console:

| Hook | When it runs |
| --- | --- |
| `ngOnChanges()` | Before `ngOnInit` and whenever an `@Input` reference changes. Logs previous and current values. |
| `ngOnInit()` | Once, after the first `ngOnChanges`. Starts a timer. |
| `ngDoCheck()` | On every change detection pass. |
| `ngAfterContentInit()` | Once, after projected content is initialized. |
| `ngAfterContentChecked()` | After every check of projected content. |
| `ngAfterViewInit()` | Once, after the view is initialized. |
| `ngAfterViewChecked()` | After every check of the view. |
| `ngOnDestroy()` | Once, when the component is removed. Clears the timer. |

`StudentComponent.ngOnInit()` loads the student records from the service.

### Service and dependency injection (`src/app/student.service.ts`)
`StudentService` holds the student data and provides:
`getStudents()`, `getStudentById()`, `addStudent()`, `updateStudent()`, `deleteStudent()`.

It is registered with `@Injectable({ providedIn: 'root' })`, so Angular creates one shared instance. `StudentComponent` receives it with `inject(StudentService)`.

## Run

```bash
npm install
npm start
```

Open http://localhost:4200 and the browser console (F12).

## Observe the lifecycle

- Load the page: all hooks fire in order.
- Click **View** or **+1 Grade**: `ngOnChanges` logs the changed input.
- Click **Destroy detail component**: `ngOnDestroy` runs and the timer stops.
