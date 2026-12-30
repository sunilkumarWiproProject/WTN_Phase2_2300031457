# 4. Microservice Communication, Kafka, Security and Resilience

## Synchronous communication (REST via Eureka + OpenFeign)

| Caller | Callee | Endpoint | Why |
|--------|--------|----------|-----|
| exam-service | question-service | `POST /internal/questions/batch`, `GET /internal/questions/random` | Copy the chosen questions into the exam |
| assessment-service | exam-service | `GET /internal/exams/{id}/full` | Get the paper and answer key to start and grade an attempt |

Feign resolves `question-service` / `exam-service` through Eureka (client-side load balancing).
Every Feign call carries the shared `X-Internal-Key` header (`common/feign/FeignAuthConfig`).
`/internal/**` endpoints require that key (role `SERVICE`) and the gateway returns 404 for them,
so the answer key can never be fetched from outside.

## Asynchronous communication (Kafka events)

All payloads are JSON strings. Topics are declared in `common/kafka/KafkaTopicsConfig` and created at startup.

| Topic | Producer | Consumer(s) | Payload fields | Effect |
|-------|----------|-------------|----------------|--------|
| `user-registered` | auth-service | notification-service | userId, username, email, fullName, role, status, occurredAt | Welcome notification; for PENDING faculty a "registration received" notice plus an "approval needed" broadcast to admins |
| `user-status-changed` | auth-service | notification-service | userId, username, email, fullName, role, status, changedBy, occurredAt | "Account approved" / "not approved" notification to the faculty member |
| `exam-scheduled` | exam-service | notification-service | examId, title, subject, durationMinutes, startTime, endTime, scheduledBy | Broadcast to all students |
| `exam-submitted` | assessment-service | result-service | attemptId, examId, examTitle, studentId, studentName, studentEmail, score, totalMarks, pendingReview, status, submittedAt | Result row created/updated (idempotent on attemptId) |
| `result-published` | result-service | notification-service | attemptId, examId, examTitle, studentId, studentEmail, score, totalMarks, percentage, grade, passed | "Your result" notification + logged email |

`exam-submitted` is published again when faculty grade a programming answer, so the result is updated.
`result-published` is only sent when nothing is left to review.

Producers never block the user: if Kafka is down, the publish failure is logged
(`max.block.ms=3000`) and the HTTP request still succeeds.

### Sequence: student submits the 60-question exam

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant G as Gateway
    participant A as assessment-service
    participant E as exam-service
    participant K as Kafka
    participant R as result-service
    participant N as notification-service
    S->>G: POST /api/assessments/attempts/7/submit (cookie)
    G->>A: + Authorization: Bearer
    A->>E: GET /internal/exams/3/full (X-Internal-Key)
    E-->>A: 60 questions + answer key
    A->>A: Evaluator: 45 correct -> 45/60
    A->>K: exam-submitted
    A-->>S: {status: SUBMITTED, score: 45, totalMarks: 60}
    K->>R: exam-submitted
    R->>R: 75%, grade B, passed (upsert)
    R->>K: result-published
    K->>N: result-published
    N->>N: store notification, log email
```

## Security

### Authentication (JWT)

- `POST /api/auth/login` checks the BCrypt hash and issues a JWT signed with HMAC-SHA
  (`app.jwt.secret`, at least 32 bytes; expiry 1 hour). Claims: `sub` (username), `uid`, `email`, `role`.
- Wrong username and wrong password return the **same** 401 message, so usernames cannot be probed.
- Tokens are verified at the gateway (`JwtGatewayFilter`) **and** again in every service
  (`common/security/JwtAuthenticationFilter`).
- Tokens must be canonical Base64url. JJWT's decoder is lenient and would accept `token + "x"` for
  HS384 keys; the extra check rejects any modified token string.

### Initial administrator password

The seeded `admin` account starts with a configured (therefore known) password, so it is flagged
`must_change_password`. Login still succeeds, but the issued JWT carries the claim `pwc: true`.
The shared `JwtAuthenticationFilter` in every service rejects such a token with
`403 {"code":"PASSWORD_CHANGE_REQUIRED"}` for everything except `GET /api/auth/me`,
`PUT /api/auth/me/password` and `POST /api/auth/logout`. The web app shows a "Set a new password" screen.
After the change a normal token is issued. At startup, an existing admin that still uses the
initial password is flagged again.

### Token storage in the browser (Frontend Exercise 7)

| Option | Decision |
|--------|----------|
| localStorage / sessionStorage | Rejected: any XSS can read and steal the token |
| **HttpOnly cookie** (chosen) | JavaScript cannot read it. `SameSite=Strict` stops it being sent by other sites (CSRF). `Secure` is enabled with `COOKIE_SECURE=true` on HTTPS |

Flow: auth-service sets `access_token` (HttpOnly, SameSite=Strict, Path=/, Max-Age=3600) →
the browser sends it automatically → the gateway converts it to `Authorization: Bearer` for the services.
The React app keeps only the user profile in memory and restores it on reload with `GET /api/auth/me`.
A unit test asserts that no token ever reaches localStorage or sessionStorage.

### Role-based authorization

Method-level `@PreAuthorize` on every controller. Summary:

| Capability | ADMIN | FACULTY | STUDENT |
|------------|:-----:|:-------:|:-------:|
| Create faculty/admin accounts | yes | no | no |
| Approve / reject faculty self-registrations | yes | no | no |
| Self-register | - | yes (needs approval) | yes (active at once) |
| Manage question bank | yes | yes | no |
| Create / schedule / delete exams | yes | yes | no |
| See draft exams and answer keys | yes | yes | no |
| Take an exam | no | no | yes (own attempt only) |
| Grade programming answers | yes | yes | no |
| Exam results and analytics | yes | yes | no |
| Own results and analytics | - | - | yes (others: 403) |

Ownership is also checked: a student cannot read or submit another student's attempt (403).

### Other controls

- Bean Validation on every request body; field errors returned as 400.
- Passwords hashed with BCrypt; the hash is never returned by any endpoint.
- Secrets come from environment variables (`local-env.ps1`, git-ignored).
- One attempt per student per exam (database unique constraint).
- Answers are rejected after the deadline or after submission (409).

## Resilience (Resilience4j circuit breaker)

Enabled for every Feign client (`spring.cloud.openfeign.circuitbreaker.enabled=true`).

| Setting | Value |
|---------|-------|
| Sliding window | 10 calls, minimum 5 |
| Failure rate threshold | 50 % |
| Wait in OPEN state | 10 s, then HALF_OPEN with 2 trial calls |
| Time limit per call | 10 s (Feign connect 2 s, read 8 s) |

Fallbacks (`QuestionClientFallbackFactory`, `ExamClientFallbackFactory`):

- Downstream down or circuit open → **503** with a clear message.
- Downstream answered 4xx (e.g. not enough questions) → the same 4xx is passed through, so a bad request
  is not reported as an outage.

### Observed behaviour with question-service stopped (`scripts/circuit-breaker-demo.ps1`)

```
call 1-5: 503 in ~4100 ms   "Question service is temporarily unavailable..." (connect timeouts, fallback used)
call 6-8: 503 in ~70-100 ms (circuit OPEN after 5 failures: no network call at all)
circuit:  QuestionClientrandomStringStringStringint = OPEN
list exams / users / notifications -> 200   (rest of the system unaffected)
after restart: create exam -> 200, circuit HALF_OPEN -> CLOSED
```

Other failure cases handled:

| Unavailable | Effect |
|-------------|--------|
| Kafka | Requests still succeed; events are logged as not published |
| result-service | Exams are still taken and graded; results appear when it restarts (Kafka keeps the events) |
| exam-service during an exam | Saving answers still works (stored in assessment-service); submit returns 503 and can be retried; the auto-submit job retries every 30 s |
| notification-service | No effect on other services; it catches up from Kafka on restart |
