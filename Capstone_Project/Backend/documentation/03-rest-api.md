# 3. REST API Endpoints

Base URL (through the gateway): `http://localhost:9000`.
Authentication: `Authorization: Bearer <jwt>` (API clients) or the HttpOnly `access_token` cookie (browser).
All errors share one JSON shape:

```json
{ "timestamp": "2026-12-29T18:22:35Z", "status": 400, "message": "Validation failed",
  "errors": { "email": "must be a well-formed email address" } }
```

Ready-to-run requests with assertions: [`postman/Online-Exam-System.postman_collection.json`](../postman/Online-Exam-System.postman_collection.json)
(full list of all 60 requests: [postman-requests.md](postman-requests.md)).

Interactive documentation: **Swagger UI at http://localhost:9000/swagger-ui.html** (all six services, selectable at
the top right; log in with `POST /api/auth/login`, then **Authorize** with the token). Each service's OpenAPI 3 spec
is also at `http://localhost:<port>/v3/api-docs`.

## auth-service (`/api/auth`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | public | Self-registration. `role` STUDENT (default, active at once) or FACULTY (created PENDING until an admin approves). ADMIN gives 400. 201 / 400 / 409 |
| POST | `/api/auth/login` | public | Returns `{token, userId, username, fullName, role}` and sets the HttpOnly cookie. 200 / 401 |
| POST | `/api/auth/logout` | public | Clears the cookie. 204 |
| GET | `/api/auth/me` | any | Current user profile (includes `mustChangePassword`, `passwordChangedAt`) |
| PUT | `/api/auth/me/password` | any | Change own password `{currentPassword, newPassword}`. 8+ chars, letter and digit, different from current and username. Returns a new token and cookie. 400 for a wrong current password |
| POST | `/api/auth/users` | ADMIN | Create FACULTY / STUDENT / ADMIN account. 201 / 400 / 403 / 409 |
| GET | `/api/auth/users` | ADMIN | List all users (with `status`) |
| GET | `/api/auth/users/pending` | ADMIN | Faculty registrations awaiting approval, oldest first |
| PUT | `/api/auth/users/{id}/approve` | ADMIN | Activate a pending/rejected account. Publishes `user-status-changed`. 409 if already active |
| PUT | `/api/auth/users/{id}/reject` | ADMIN | Reject a pending registration. Publishes `user-status-changed` |

Login returns **403** with a clear message for a PENDING or REJECTED account. The password is checked first,
so a wrong password always returns the same 401 and the account status is never revealed.

## question-service (`/api/questions`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/questions` | FACULTY, ADMIN | Create MCQ (`optionA-D`, `correctOption`) or PROGRAMMING (`sampleInput`, `sampleOutput`) question |
| GET | `/api/questions?subject=&type=&difficulty=` | FACULTY, ADMIN | Search the bank |
| GET | `/api/questions/{id}` | FACULTY, ADMIN | One question |
| PUT | `/api/questions/{id}` | FACULTY, ADMIN | Update |
| DELETE | `/api/questions/{id}` | FACULTY, ADMIN | Delete. 204 |
| GET | `/api/questions/subjects` | FACULTY, ADMIN | Distinct subjects |
| POST | `/internal/questions/batch` | service key | Questions by ids (used by exam-service) |
| GET | `/internal/questions/random?subject=&type=&difficulty=&count=` | service key | Random selection |

## exam-service (`/api/exams`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/exams` | FACULTY, ADMIN | Create a DRAFT exam from `questionIds` **or** `random {subject,type,difficulty,count}` |
| PUT | `/api/exams/{id}/schedule` | FACULTY, ADMIN | Set `startTime` / `endTime`; window must be at least the duration. Publishes `exam-scheduled` |
| GET | `/api/exams` | any | Students see SCHEDULED exams only; staff see all |
| GET | `/api/exams/{id}` | any | Summary (students: 404 for drafts) |
| GET | `/api/exams/{id}/detail` | FACULTY, ADMIN | Includes questions and answer key |
| DELETE | `/api/exams/{id}` | FACULTY, ADMIN | Delete a DRAFT. 409 if scheduled |
| GET | `/internal/exams/{id}/full` | service key | Full exam with answer key (used by assessment-service) |

## assessment-service (`/api/assessments`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/assessments/start/{examId}` | STUDENT | Start or resume. Returns questions **without** answers and `remainingSeconds` |
| GET | `/api/assessments/attempts/{id}` | STUDENT (owner) | Resume an attempt |
| PUT | `/api/assessments/attempts/{id}/answers` | STUDENT (owner) | Save one answer `{examQuestionId, selectedOption | codeAnswer}`. 409 after deadline/submission |
| POST | `/api/assessments/attempts/{id}/submit` | STUDENT (owner) | Submit and auto-evaluate. Publishes `exam-submitted` |
| GET | `/api/assessments/my` | STUDENT | My attempts |
| GET | `/api/assessments/exam/{examId}/attempts` | FACULTY, ADMIN | All attempts of an exam |
| GET | `/api/assessments/attempts/{id}/review` | FACULTY, ADMIN | Answers with answer key |
| PUT | `/api/assessments/attempts/{id}/grade` | FACULTY, ADMIN | Award marks to a programming answer `{examQuestionId, marks}` |

## result-service (`/api/results`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/results/me` | STUDENT | My results |
| GET | `/api/results/student/{studentId}` | owner, FACULTY, ADMIN | A student's results (students: own only, else 403) |
| GET | `/api/results/exam/{examId}` | FACULTY, ADMIN | Ranked results of an exam (ties share a rank) |
| GET | `/api/results/analytics/exam/{examId}` | FACULTY, ADMIN | Average, highest, lowest, pass rate, grade distribution |
| GET | `/api/results/analytics/student/{studentId}` | owner, FACULTY, ADMIN | Exams taken, average/best %, trend over time |

## notification-service (`/api/notifications`)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/notifications/me` | any | Personal notifications plus broadcasts for the caller's role |

## Operational endpoints (direct to each service, not through the gateway)

| Path | Description |
|------|-------------|
| `/actuator/health` | Health, including circuit breaker health on exam and assessment services |
| `/actuator/circuitbreakers` | Circuit breaker states (exam-service :8083, assessment-service :8084) |
| `http://localhost:8761` | Eureka dashboard |
| `http://localhost:8090` | Kafka UI: topics and messages |

## Status codes used

| Code | Meaning in this API |
|------|---------------------|
| 200 / 201 / 204 | Success |
| 400 | Validation failed (field errors in `errors`) or a business rule was broken |
| 401 | Missing, invalid, tampered or expired token; wrong password |
| 403 | Authenticated but the role (or ownership) does not allow it |
| 404 | Not found; also returned by the gateway for any `/internal/**` path |
| 409 | Conflict: duplicate username, exam not open, attempt already submitted, time is up |
| 503 | A downstream service is unavailable (circuit breaker fallback) |
