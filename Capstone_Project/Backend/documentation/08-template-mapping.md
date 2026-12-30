# 8. How this project follows the capstone template

## Why the service names differ

The capstone guide gives a **suggested** structure that uses a student / course / marks example:

```
capstone-project/
  frontend/  student-service/  course-service/  marks-service/
  api-gateway/  eureka-server/  database/  documentation/
```

The selected problem statement, **Online Examination and Assessment System**, names its own six microservices:
*AuthService, QuestionService, ExamService, AssessmentService, ResultService, NotificationService*.
This project uses exactly those names, so the code matches the problem statement. Every folder and
responsibility of the template is still present; the table below shows where.

## Folder-by-folder mapping

| Template folder | Purpose in the template | In this project | Notes |
|-----------------|-------------------------|-----------------|-------|
| `frontend/` | Angular or React UI | `Frontend/` (React 18 + TypeScript) | Same role |
| `student-service/` | Student registration | `auth-service/` | Registers students **and** faculty, login, JWT, roles, approvals, passwords |
| `course-service/` | Course management | `question-service/` + `exam-service/` | The "courses" of an exam system are question banks (by subject) and exams |
| `marks-service/` | Marks management | `assessment-service/` + `result-service/` | Marks are produced by evaluating attempts, then turned into results and analytics |
| (Kafka consumer, notifications) | Exercise "Implement notification functionality" | `notification-service/` | Consumes the Kafka events |
| `api-gateway/` | Spring Cloud Gateway | `api-gateway/` | Same name |
| `eureka-server/` | Service registry | `eureka-server/` | Same name |
| `database/` | SQL scripts | `database/` | `schema.sql`, `reset-data.sql`, `sample-data.sql` |
| `documentation/` | Project documentation | `documentation/` | Same name |
| (shared code) | - | `common/` | JWT, security filter, error handler and Kafka topics shared by all services (avoids copy-paste) |

On GitHub the frontend is in `Capstone_Project/Frontend` and everything else in `Capstone_Project/Backend`.

## Exercise-by-exercise mapping

Every exercise of the guide, with the template's example and where it is done here.

### Backend microservices development

| Exercise | Template example | This project |
|----------|------------------|--------------|
| 1. Student Registration Service | student-service | `auth-service`: `POST /api/auth/register` (students active at once, faculty pending approval) |
| 2. Course Management Service | course-service | `question-service` (question bank CRUD) and `exam-service` (create and schedule exams) |
| 3. Marks Management Service | marks-service | `assessment-service` (automatic MCQ marking, manual marks for code answers) and `result-service` (percentage, grade, rank) |
| 4. Spring Data JPA | entities + repositories | JPA entities and `JpaRepository` in every service (`model/`, `repository/` packages) |
| 5. Configure MySQL | MySQL datasource | One MySQL database per service: `auth_db`, `question_db`, `exam_db`, `assessment_db`, `result_db`, `notification_db` |
| 6. REST APIs | CRUD endpoints | 40+ endpoints, see [03-rest-api.md](03-rest-api.md) and Swagger UI |
| 7. Test with Postman | Postman collection | `postman/` collection: 60 requests, 89 assertions ([postman-requests.md](postman-requests.md)) |

### Microservices communication and security

| Exercise | This project |
|----------|--------------|
| 1. Register services with Eureka | All 7 services register (http://localhost:8761) |
| 2. Spring Cloud Gateway | `api-gateway` routes `/api/**` with `lb://` load balancing |
| 3. Communication between services | OpenFeign: exam → question, assessment → exam; Kafka events between services |
| 4. Spring Security | Shared `SecurityConfig` and JWT filter in every service |
| 5. JWT authentication | Login issues a JWT; verified at the gateway and in every service |
| 6. Roles Admin / Faculty / Student | `@PreAuthorize` on every endpoint; table in [04-kafka-security-resilience.md](04-kafka-security-resilience.md) |
| 7. Test unauthorized / authorized requests | Postman folder "Security" (401, 403, 404) and MockMvc integration tests |

### Frontend

| Exercise | Template page | This project's page |
|----------|---------------|---------------------|
| 1. Login page | Login | Login (`/login`) |
| 2. Student registration page | Student Registration | Register (`/register`), Student or Faculty |
| 3. Student dashboard | Student Dashboard | Dashboard (`/`), role-specific workflow, stats, exams, notifications, trend |
| 4. Course management page | Course Management | Question Bank (`/questions`) and Examinations (`/exams`) |
| 5. Marks management page | Marks Management | Results & Analytics (`/results`): marks, ranking, grading of code answers |
| 6. Integrate with REST APIs | Axios / HttpClient | Axios client through the gateway (`src/api/client.ts`) |
| 7. Store and send JWT securely | Token storage | HttpOnly, SameSite=Strict cookie (JavaScript cannot read it) |

### Kafka and advanced features

| Exercise | This project |
|----------|--------------|
| 1. Kafka producer and consumer | Producers in auth, exam, assessment, result; consumers in result and notification |
| 2. Publish student registration events | `user-registered` topic (auth-service) |
| 3. Consume events in another service | notification-service consumes `user-registered`; result-service consumes `exam-submitted` |
| 4. Notification functionality | notification-service stores notifications and logs emails; shown on the dashboard |
| 5. Resilience4J circuit breaker | On both Feign clients, with fallbacks |
| 6. Behaviour when a service is down | `scripts/circuit-breaker-demo.ps1` stops question-service and shows the fallback and recovery |

### Testing, debugging and GenAI

| Exercise | This project |
|----------|--------------|
| 1. JUnit tests | 92 backend tests |
| 2. Mockito tests | Service tests with `@Mock` repositories and clients (e.g. `AssessmentServiceTest`, `AuthServiceTest`) |
| 3. Frontend form and validation tests | Vitest + Testing Library (`frontend/src/test`) |
| 4. Test all REST APIs | Postman collection + `scripts/e2e-case-study.ps1` |
| 5. Debug integration errors | Documented in [06-genai-usage.md](06-genai-usage.md) |
| 6. GenAI use | [06-genai-usage.md](06-genai-usage.md): explanation, debugging, tests, API docs, code review |

## Short answer for the evaluator

> "The template's student / course / marks services are an example. My problem statement defines six
> services (Auth, Question, Exam, Assessment, Result, Notification), so I used those names. Student
> registration is in auth-service, course management is split into question-service and exam-service,
> and marks management is split into assessment-service and result-service. The gateway, Eureka,
> database and documentation folders are the same as in the template."
