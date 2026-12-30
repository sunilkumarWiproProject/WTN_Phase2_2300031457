# Capstone Project

## ExamPortal: Online Examination and Assessment System

A microservice-based platform where **administrators and faculty build question banks, schedule examinations and
evaluate student performance**, and **students take timed exams online and get their results instantly**.

> **Case study.** Faculty creates a 60-question examination with a 60-minute duration. Students attend the
> examination, and the system automatically evaluates objective questions and generates results.
> This flow is implemented end to end and verified by `Backend/scripts/e2e-case-study.ps1` (34 automated checks).

| Folder | Contents |
|--------|----------|
| [`Frontend/`](Frontend) | React + TypeScript web application |
| [`Backend/`](Backend) | Spring Boot microservices, API gateway, Eureka, database scripts, Postman collection, documentation, scripts |

---

## Contents

1. [Features](#features)
   - [Capstone Outputs](#capstone-outputs)
2. [Architecture](#architecture)
3. [Technology stack](#technology-stack)
4. [Project structure](#project-structure)
5. [Getting started](#getting-started)
6. [First sign-in and accounts](#first-sign-in-and-accounts)
7. [Using the application](#using-the-application)
8. [REST API overview and Swagger UI](#rest-api-overview-and-swagger-ui)
9. [Kafka events](#kafka-events)
10. [Security](#security)
11. [Testing](#testing)
12. [Mapping to the capstone template](#mapping-to-the-capstone-template)
13. [Documentation index](#documentation-index)

---

## Features

| Module | What it does |
|--------|--------------|
| **Student and Faculty Authentication** | Registration, login, JWT in an HttpOnly cookie, three roles (Admin, Faculty, Student). Faculty self-registration requires **administrator approval**. Every user can **change their password**; the initial admin password **must be changed at first sign-in**. |
| **Question Bank Management** | Faculty create, edit, search and delete questions by subject, topic and difficulty. |
| **MCQ and Programming Questions** | MCQs (four options, one correct answer) are graded automatically; programming questions (sample input/output) are graded by faculty. |
| **Examination Creation and Scheduling** | Three-step wizard: details, pick questions (or random selection), review. Schedule an opening and closing time; students are notified. |
| **Online Examination with Timer** | Full-screen exam, server-enforced deadline, answers saved instantly, flag for review, question palette, keyboard shortcuts, automatic submission at 00:00. |
| **Automatic Answer Evaluation** | MCQs scored on submit; expired attempts are auto-submitted by a background job even if the browser was closed. |
| **Result Generation** | Percentage, grade (A+ to F), pass/fail (40%), ranking with ties, published through Kafka. |
| **Student Performance Analytics** | Per-exam averages, highest/lowest, pass rate, grade distribution; per-student trend over time. |
| **Notifications** | Welcome, approval requests, approval decisions, exam scheduled and result notifications, driven by Kafka events. |

### Capstone Outputs

All images are in [`Capstone_Outputs/`](Capstone_Outputs).

**Sign in**

| Login page |
|---|
| ![Login page](Capstone_Outputs/00-login-page.png) |

**Faculty registration and admin approval**

| Faculty registration submitted | Admin dashboard: approval pending |
|---|---|
| ![Faculty registration submitted](Capstone_Outputs/01-faculty-registration-submitted.png) | ![Admin dashboard with pending approval](Capstone_Outputs/02-admin-dashboard-approval-pending.png) |

| Faculty approval request | User management |
|---|---|
| ![Faculty approval request](Capstone_Outputs/03-admin-faculty-approval-request.png) | ![User management](Capstone_Outputs/04-admin-user-management.png) |

**Faculty: workflow, exam creation and scheduling**

| Faculty dashboard | Create exam wizard |
|---|---|
| ![Faculty dashboard](Capstone_Outputs/05-faculty-dashboard.png) | ![Create exam wizard](Capstone_Outputs/06-faculty-create-exam-wizard.png) |

| Examinations |
|---|
| ![Examinations list](Capstone_Outputs/07-faculty-examinations.png) |

**Student: dashboard and results**

| Student dashboard | Student results |
|---|---|
| ![Student dashboard](Capstone_Outputs/08-student-dashboard.png) | ![Student results](Capstone_Outputs/09-student-results.png) |

**Results, analytics and administration**

| Results and analytics | Admin dashboard |
|---|---|
| ![Results and analytics](Capstone_Outputs/10-results-and-analytics.png) | ![Admin dashboard](Capstone_Outputs/11-admin-dashboard.png) |

**Infrastructure: API gateway, Eureka, Kafka and MySQL**

| API gateway | Eureka service registry |
|---|---|
| ![API gateway](Capstone_Outputs/12-api-gateway.png) | ![Eureka dashboard](Capstone_Outputs/13-eureka-dashboard.png) |

| Kafka UI | MySQL (database per service) |
|---|---|
| ![Kafka UI](Capstone_Outputs/14-kafka-ui.png) | ![MySQL Workbench](Capstone_Outputs/15-mysql-database.png) |

**Swagger UI: interactive API documentation for all six services**

| Swagger UI: service selector and API gateway server | Auth-service endpoints |
|---|---|
| ![Swagger UI overview](Capstone_Outputs/16-swagger-ui-overview.png) | ![Swagger auth endpoints](Capstone_Outputs/17-swagger-auth-endpoints.png) |

| Request and response schemas |
|---|
| ![Swagger schemas](Capstone_Outputs/18-swagger-schemas.png) |

---

## Architecture

```mermaid
flowchart LR
    U[React SPA :5173] -->|/api/** + HttpOnly JWT cookie| G[API Gateway :9000]
    P[Postman / Swagger UI] -->|Bearer JWT| G
    G --> AUTH[auth-service :8081]
    G --> Q[question-service :8082]
    G --> E[exam-service :8083]
    G --> A[assessment-service :8084]
    G --> R[result-service :8085]
    G --> N[notification-service :8086]
    E -- Feign + circuit breaker --> Q
    A -- Feign + circuit breaker --> E
    AUTH -. user-registered / user-status-changed .-> K[(Kafka)]
    E -. exam-scheduled .-> K
    A -. exam-submitted .-> K
    K -. exam-submitted .-> R
    R -. result-published .-> K
    K -.-> N
    EU[Eureka :8761]
    AUTH --- D1[(auth_db)]
    Q --- D2[(question_db)]
    E --- D3[(exam_db)]
    A --- D4[(assessment_db)]
    R --- D5[(result_db)]
    N --- D6[(notification_db)]
```

- **API Gateway** (Spring Cloud Gateway): single entry point, validates the JWT, routes through Eureka, hides `/internal/**`.
- **Eureka**: service registry; every service registers itself, so no hard-coded addresses.
- **Database per service**: six MySQL schemas; services never read each other's tables.
- **Synchronous calls** use OpenFeign with **Resilience4j** circuit breakers and fallbacks.
- **Asynchronous events** use **Kafka**, so results and notifications never slow down or block a submission.

Full details: [Backend/documentation/01-architecture.md](Backend/documentation/01-architecture.md).

---

## Technology stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite, React Router, Axios |
| Backend | Java 17, Spring Boot 3.2, Spring Data JPA, Spring Security, Bean Validation |
| Microservices | Spring Cloud 2023: Eureka, Gateway, OpenFeign, Resilience4j |
| Messaging | Apache Kafka 3.8 (KRaft) in Docker, Kafka UI |
| Database | MySQL 8 |
| Security | JWT (JJWT 0.12), BCrypt, role-based `@PreAuthorize` |
| API documentation | springdoc-openapi 2.5 (OpenAPI 3 + Swagger UI), aggregated at the gateway |
| Testing | JUnit 5, Mockito, MockMvc + H2, Vitest + Testing Library, Postman/Newman |

---

## Project structure

```
Capstone_Project/
├── README.md
├── Capstone_Outputs/             Screenshots of the application and infrastructure
├── Frontend/                     React + TypeScript web application (Vite, port 5173)
│   └── src/  (pages, components, api client, auth, tests)
└── Backend/
    ├── api-gateway/              Spring Cloud Gateway + Swagger UI (port 9000)
    ├── eureka-server/            Service registry (port 8761)
    ├── common/                   Shared JWT, security filter, error handling, Kafka topics, OpenAPI config
    ├── auth-service/             Authentication, users, roles, approvals, passwords (8081)
    ├── question-service/         Question bank (8082)
    ├── exam-service/             Exam creation and scheduling (8083)
    ├── assessment-service/       Exam attempts, timer, automatic evaluation (8084)
    ├── result-service/           Results, ranking, analytics (8085)
    ├── notification-service/     Notifications from Kafka events (8086)
    ├── database/                 schema.sql, reset-data.sql, sample-data.sql
    ├── postman/                  Postman collection (60 requests, 89 tests)
    ├── documentation/            Architecture, database, APIs, Kafka/security, GenAI, demo script, template mapping
    ├── scripts/                  End-to-end, approval, password and circuit-breaker checks; restart helper
    ├── docker-compose.yml        Kafka + Kafka UI
    ├── start-all.ps1 / stop-all.ps1
    ├── local-env.example.ps1     Template for local settings (copy to local-env.ps1)
    └── pom.xml                   Maven multi-module parent
```

---

## Getting started

### Prerequisites

| Tool | Version | Check |
|------|---------|-------|
| Java (JDK) | 17 | `java -version` |
| Maven | 3.9+ | `mvn -v` |
| Node.js | 18+ | `node -v` |
| MySQL | 8.0 on port 3306 | MySQL Workbench or `mysql --version` |
| Docker Desktop | running | whale icon in the system tray |

### 1. Get the code

```powershell
git clone https://github.com/sunilkumarWiproProject/WTN_Phase2_2300031457.git
cd WTN_Phase2_2300031457\Capstone_Project
```

### 2. Configure local settings (once)

```powershell
cd Backend
Copy-Item local-env.example.ps1 local-env.ps1
notepad local-env.ps1        # set DB_PASSWORD, JWT_SECRET, INTERNAL_KEY
```

`local-env.ps1` is git-ignored, so secrets never reach the repository.
The databases are created automatically on first start (`createDatabaseIfNotExist`);
the reference schema is in [Backend/database/schema.sql](Backend/database/schema.sql).

### 3. Install the frontend dependencies (once)

```powershell
cd ..\Frontend
npm install
```

### 4. Start the backend (terminal 1, in `Capstone_Project\Backend`)

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass   # allow the project scripts in this terminal
.\start-all.ps1              # first time: builds, runs all tests, then starts everything
.\start-all.ps1 -SkipBuild   # later: start without rebuilding
```

The script starts Kafka (Docker), Eureka, the gateway and the six services, then waits until all seven
are registered and prints **READY** (2-3 minutes). Logs are written to `Backend/logs/<service>.log`.

### 5. Start the website (terminal 2, in `Capstone_Project\Frontend`)

```powershell
npm run dev
```

Open **http://localhost:5173**.

### Stop

```powershell
# terminal 2: Ctrl+C
# terminal 1 (Backend folder):
.\stop-all.ps1
docker compose down          # optional: stop Kafka too
```

### Useful URLs

| What | URL |
|------|-----|
| Web application | http://localhost:5173 |
| API gateway (base URL for Postman) | http://localhost:9000 |
| **Swagger UI (all services, try the APIs in the browser)** | http://localhost:9000/swagger-ui.html |
| Eureka dashboard | http://localhost:8761 |
| Kafka UI | http://localhost:8090 |
| Circuit breaker state | http://localhost:8083/actuator/circuitbreakers |

---

## First sign-in and accounts

The database starts with a single account:

| Username | Initial password | Role |
|----------|------------------|------|
| `admin` | `Admin@123` (or `ADMIN_PASSWORD` from `local-env.ps1`) | Administrator |

1. Sign in as **admin**. Because the initial password is publicly known, the application shows
   **"Set a new password"** and every API rejects the session (`403 PASSWORD_CHANGE_REQUIRED`) until it is changed.
2. Choose a new password (8+ characters, letters and a digit). You are then taken to the dashboard.
3. Any user can change their password later under **My Account** (click your name in the sidebar).

Other accounts are created through the application:

| Account | How |
|---------|-----|
| Student | **Register → Student**. Active immediately. |
| Faculty | **Register → Faculty**. Created as *pending*; the admin approves it under **Users**. Or the admin creates it directly with **Add user**. |
| Administrator | Only another administrator can create one (**Users → Add user**). |

---

## Using the application

1. **Admin**: approve faculty registrations (Users page; the sidebar shows a count of pending requests).
2. **Faculty**: Question Bank → add MCQ and programming questions.
3. **Faculty**: Examinations → Create exam (e.g. 60 questions, 60 minutes) → Schedule (e.g. "Open now · 2 hours").
4. **Student**: Dashboard or Examinations → Start → answer, flag, submit (or let the timer submit).
5. **Student**: the score appears immediately; Results shows percentage, grade and trend.
6. **Faculty**: Results & Analytics → ranking, grade distribution; Review → grade programming answers.

Each dashboard shows these steps as a workflow, with completed steps in green and the next step highlighted.

---

## REST API overview and Swagger UI

All endpoints are under `http://localhost:9000/api`. Full reference: [Backend/documentation/03-rest-api.md](Backend/documentation/03-rest-api.md).

| Service | Main endpoints |
|---------|----------------|
| auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/me/password`, `GET/POST /auth/users`, `GET /auth/users/pending`, `PUT /auth/users/{id}/approve`, `PUT /auth/users/{id}/reject` |
| question | `GET/POST /questions`, `GET/PUT/DELETE /questions/{id}`, `GET /questions/subjects` |
| exam | `GET/POST /exams`, `GET /exams/{id}`, `GET /exams/{id}/detail`, `PUT /exams/{id}/schedule`, `DELETE /exams/{id}` |
| assessment | `POST /assessments/start/{examId}`, `PUT /assessments/attempts/{id}/answers`, `POST /assessments/attempts/{id}/submit`, `GET /assessments/my`, review and grade endpoints |
| result | `GET /results/me`, `GET /results/exam/{id}`, `GET /results/analytics/exam/{id}`, `GET /results/analytics/student/{id}` |
| notification | `GET /notifications/me` |

Errors always have the same shape: `{ "timestamp", "status", "message", "errors"? }`.

### Swagger UI (interactive API documentation)

Open **http://localhost:9000/swagger-ui.html** and choose a service in the **Select a definition** box at the top right.

1. Select **auth-service**, open `POST /api/auth/login`, click **Try it out**, enter your username and password, then **Execute**.
2. Copy the `token` value from the response.
3. Click **Authorize** (top right), paste the token, click **Authorize**. The token is remembered for every service.
4. Try any endpoint. Requests go through the API gateway, so the same security rules apply as in the web app.

Each service also serves its own spec at `/v3/api-docs` and UI at `/swagger-ui.html` (e.g. http://localhost:8082/swagger-ui.html).
Internal service-to-service endpoints (`/internal/**`) are deliberately left out.

### Postman

Collection: [Backend/postman/Online-Exam-System.postman_collection.json](Backend/postman/Online-Exam-System.postman_collection.json),
60 requests and 89 assertions. The full list of requests is in
[Backend/documentation/postman-requests.md](Backend/documentation/postman-requests.md).
Set the collection variable `adminPassword` to your admin password before running it.

---

## Kafka events

| Topic | Producer | Consumer | Purpose |
|-------|----------|----------|---------|
| `user-registered` | auth | notification | Welcome message; approval request to admins for faculty |
| `user-status-changed` | auth | notification | Faculty approved / rejected |
| `exam-scheduled` | exam | notification | Tell students about a new exam |
| `exam-submitted` | assessment | result | Generate the result |
| `result-published` | result | notification | Tell the student their result |

---

## Security

- Passwords hashed with **BCrypt**; never returned by any endpoint.
- **JWT** signed with HMAC-SHA, verified at the gateway **and** in every service.
- Browser stores the token in an **HttpOnly, SameSite=Strict** cookie (not readable by JavaScript).
- **Role-based authorization** with `@PreAuthorize`; students can only see their own attempts and results.
- **Initial admin password must be changed**; enforced by a JWT claim checked in every service.
- **Faculty accounts require admin approval**; the account status is only revealed after a correct password.
- Exam **deadline enforced on the server**; answers after the deadline are rejected; the answer key never reaches students.
- `/internal/**` service-to-service endpoints need a shared key and are hidden by the gateway (404).
- Secrets come from environment variables; `local-env.ps1` and database backups are git-ignored.

Details: [Backend/documentation/04-kafka-security-resilience.md](Backend/documentation/04-kafka-security-resilience.md).

---

## Testing

Run the backend commands in `Capstone_Project\Backend` and the frontend command in `Capstone_Project\Frontend`.

| Suite | Command | Count |
|-------|---------|-------|
| Backend unit + integration (JUnit 5, Mockito, MockMvc) | `mvn test` | 92 tests |
| Frontend (Vitest, Testing Library: forms, validation, timer, auth flows) | `npm test` | 39 tests |
| REST APIs (Postman collection via Newman) | `npx newman run postman\Online-Exam-System.postman_collection.json --env-var adminPassword=<your admin password>` | 60 requests, 89 assertions |
| Case study end to end (60 questions, 60 minutes, auto-graded, Kafka result) | `.\scripts\e2e-case-study.ps1 -AdminPassword <your admin password>` | 34 checks |
| Faculty approval flow | `.\scripts\faculty-approval-check.ps1 -AdminPassword <...>` | 14 checks |
| Change password | `.\scripts\password-change-check.ps1` | 10 checks |
| Circuit breaker (stops question-service, shows fallback and recovery) | `.\scripts\circuit-breaker-demo.ps1 -AdminPassword <...>` | demo |

> The API scripts and the Postman collection create test users and exams. Run them against a test database,
> or afterwards restore a clean state (admin only; the admin's password is kept) by running
> `database\reset-data.sql`: in MySQL Workbench use **File → Open SQL Script** and execute it, or in PowerShell run
> `Get-Content database\reset-data.sql | mysql -u root -p` (PowerShell has no `<` redirection). Back up first.

---

## Mapping to the capstone template

The capstone guide suggests `student-service`, `course-service` and `marks-service` as an **example**.
The Online Examination problem statement names its own six microservices, so this project uses those names
and keeps every part of the template. Exercise-by-exercise details:
[Backend/documentation/08-template-mapping.md](Backend/documentation/08-template-mapping.md).

| Template item | This project |
|---------------|--------------|
| `frontend/` | `Frontend/` (React) |
| `student-service` (Student Registration) | `auth-service` (student and faculty registration, login, roles) |
| `course-service` (Course Management) | `question-service` (question bank) + `exam-service` (exam creation and scheduling) |
| `marks-service` (Marks Management) | `assessment-service` (attempts, auto-evaluation, grading) + `result-service` (results, analytics) |
| NotificationService (Kafka consumer) | `notification-service` |
| `api-gateway/`, `eureka-server/` | `Backend/api-gateway/`, `Backend/eureka-server/` |
| `database/` | `Backend/database/` (schema, reset and sample SQL) |
| `documentation/` | `Backend/documentation/` |
| Login, Student Registration, Student Dashboard, Course Management, Marks Management pages | Login, Register, Dashboard, Question Bank + Examinations, Results & Analytics |

---

## Documentation index

| Document | Contents |
|----------|----------|
| [01-architecture.md](Backend/documentation/01-architecture.md) | Problem statement, modules, architecture diagram, design decisions |
| [02-database-design.md](Backend/documentation/02-database-design.md) | ER diagram, tables, grading rules |
| [03-rest-api.md](Backend/documentation/03-rest-api.md) | Every endpoint, role and status code |
| [04-kafka-security-resilience.md](Backend/documentation/04-kafka-security-resilience.md) | Feign, Kafka topics, JWT, roles, circuit breaker |
| [06-genai-usage.md](Backend/documentation/06-genai-usage.md) | How GenAI was used: explanation, debugging, tests, docs, review |
| [07-demo-script.md](Backend/documentation/07-demo-script.md) | Demonstration script and screenshot checklist |
| [08-template-mapping.md](Backend/documentation/08-template-mapping.md) | How the student / course / marks template maps to this project, exercise by exercise |
| [postman-requests.md](Backend/documentation/postman-requests.md) | All 60 Postman requests with expected status codes |
