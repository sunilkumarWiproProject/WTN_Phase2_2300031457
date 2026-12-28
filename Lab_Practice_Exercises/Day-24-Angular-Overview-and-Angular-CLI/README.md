# Angular Overview and Angular CLI

A student Angular application (`student-angular-app`) created with Angular CLI.

## Prerequisites

- Node.js (LTS) and npm
- Angular CLI: `npm install -g @angular/cli`

## Run the app

```
npm install
ng serve -o
```

The app opens at http://localhost:4200.

## Build

```
ng build
```

Output goes to `dist/student-angular-app`.

## Output

Exercise 1 and 2: the app running with the Header, Home, Student and Footer components.

![Exercise 1 and 2 output](images/Exercise1-2-output.png)

Exercise 3: Property Binding output.

![Exercise 3 output](images/Exercise3-output.png)

## Project structure

| Path | Purpose |
| --- | --- |
| `src/` | Application source code |
| `src/app/` | Root component, config and routes |
| `src/main.ts` | Entry point that bootstraps the app |
| `public/` | Static assets (favicon, etc.) |
| `angular.json` | Angular CLI workspace configuration |
| `package.json` | Dependencies and npm scripts |

## Components

Created with `ng generate component components/<name>` in `src/app/components/`:

- Header (`app-header`)
- Footer (`app-footer`)
- Home (`app-home`)
- Student (`app-student`)
