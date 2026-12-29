# Day-26-Nested-Components-and-Component-Communication

An Angular app that shows how nested components share data using `@Input`, `@Output` and `EventEmitter`.

## Output

![App output](Screenshot.png)

Clicking a student card highlights it, and the parent component shows the selected student.

## Exercises

| # | Exercise | Where |
|---|----------|-------|
| 1 | Create `ParentComponent` and `ChildComponent` | `src/app/parent/`, `src/app/child/` |
| 2 | Pass student information from parent to child using `@Input` | Parent binds `[students]="students"`, child declares `@Input() students` |
| 3 | Send the selected student from child to parent using `@Output` and `EventEmitter` | Child emits `studentSelected`, parent handles it in `onStudentSelected()` |
| 4 | Create a reusable `StudentCard` component | `src/app/student-card/` |
| 5 | Display multiple student cards using the parent component | Child renders one `<app-student-card>` per student with `@for` |

## Data flow

```
ParentComponent  (owns the students array)
   │  [students]            ▲ (studentSelected)
   ▼                        │
ChildComponent   (renders the list, tracks selection)
   │  [student]             ▲ (select)
   ▼                        │
StudentCardComponent (displays one student)
```

## Project structure

```
src/
├── index.html
├── main.ts
├── styles.css
└── app/
    ├── app.component.ts
    ├── student.model.ts
    ├── parent/parent.component.ts
    ├── child/child.component.ts
    └── student-card/student-card.component.ts
```

## Run locally

Requires Node.js 20.19 or later.

```bash
npm install
npm start
```

Then open http://localhost:4200.
