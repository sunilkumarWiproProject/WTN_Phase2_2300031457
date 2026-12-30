# 6. Use of GenAI in this project

GenAI (an AI coding assistant in the Kiro IDE) was used for five activities. Every suggestion was
reviewed, and every claim below was checked by running the code or the tests.
The examples are real issues found while building this project.

## 6.1 Code explanation

**Prompt:** "Explain how a request from the browser reaches assessment-service and how the user is identified."

**Summary of the explanation (verified against the code):**
1. The browser sends `/api/...` to the Vite dev server, which proxies it to the gateway (port 9000).
2. `JwtGatewayFilter` reads the token from the `access_token` HttpOnly cookie (or a Bearer header),
   verifies the signature and expiry, and forwards it as `Authorization: Bearer`.
3. The gateway resolves `lb://assessment-service` through Eureka.
4. In the service, `JwtAuthenticationFilter` validates the token again and puts an `AuthUser`
   (userId, username, email, role) into the Spring Security context with authority `ROLE_<role>`.
5. `@PreAuthorize("hasRole('STUDENT')")` checks the role; `CurrentUser.get()` gives the controller the user.

## 6.2 Debugging suggestions

| Symptom | AI-assisted diagnosis | Fix |
|---------|----------------------|-----|
| A token with an `x` appended was accepted (Postman test "Tampered token" got 200) | The 51-byte secret makes JJWT pick HS384. Its 64-character signature has no padding bits, and JJWT's lenient Base64 decoder ignores a dangling 65th character, so the same signature bytes are decoded. It is not a forgery, but a modified token must not be accepted. | Added a canonical Base64url check in `JwtUtil` and `JwtGatewayFilter`, plus regression tests for HS384. |
| API gateway failed with "Port 8080 was already in use" | Another Java process on the machine was already listening on 8080. | Gateway port made configurable (`GATEWAY_PORT`), default 9000. |
| Notification consumers logged `UNKNOWN_TOPIC_OR_PARTITION` hundreds of times at startup | Topics were only created when the first message was produced. | `KafkaTopicsConfig` declares all four topics as `NewTopic` beans so they exist at startup. |
| End-to-end script reported "welcome notification missing", but the database had the row | Windows PowerShell 5.1 returns a JSON array from `Invoke-RestMethod` as one object, so `Where-Object type -eq` matched nothing. The bug was in the test script, not the service. | Re-enumerate the response before filtering. |
| A security test expected 403 for a bad internal key but got 401 | No authentication was set, so Spring Security's entry point answers 401 (403 is for authenticated users without permission). | Corrected the expectation; behaviour is right. |
| Integration test passed alone but failed in the full build | The shell still had `INTERNAL_KEY` from `local-env.ps1`, overriding the test default. | Tests pin their own properties (`app.internal.key=test-internal-key`). |
| Circuit breaker demo showed an empty error message | PowerShell 5.1 does not expose the body of chunked error responses. | Demo uses `curl.exe`. |

## 6.3 Test case generation

The AI proposed test cases from the requirements, especially edge cases:

- **Case study:** 60 questions, 45 correct, 10 wrong, 5 unanswered → 45/60, 75 %, grade B, passed
  (`EvaluatorTest.sixtyQuestionExamCaseStudy`, `scripts/e2e-case-study.ps1`).
- **Timer:** deadline is `min(start + duration, window end)`; answers after the deadline → 409;
  late submit → `AUTO_SUBMITTED`; the scheduler keeps going when one attempt fails.
- **Security:** no token, tampered token, expired token, wrong secret, wrong role, another student's attempt,
  internal endpoint with a user token.
- **Data integrity:** duplicate question ids, unknown question id, window shorter than duration,
  idempotent result upsert, ties in ranking.
- **Frontend:** required fields, invalid email, weak password, password mismatch, server error display,
  the timer firing `onExpire` exactly once, and no token in web storage.

## 6.4 API documentation

The AI drafted [`03-rest-api.md`](03-rest-api.md) from the controllers: every endpoint, role, status code
and error format. The Postman collection was then written so that each documented status code is
asserted by a test (78 assertions), so the documentation is checked against the running system.

## 6.5 Code review

Findings from an AI review pass and what was done:

| Finding | Action |
|---------|--------|
| Answer key must never reach the student | `PaperQuestion` has no `correctOption`; a unit test checks the record has no such field; Postman checks the response text |
| Client-side timer can be manipulated | Deadline enforced on the server; client countdown uses server `remainingSeconds` |
| Double-click on "Start" could create two attempts | Unique `(exam_id, student_id)` constraint plus catch-and-reload |
| Kafka redelivery could duplicate results | Unique `attempt_id` and upsert |
| Editing a bank question would change past exams | Exam stores a snapshot of each question |
| Login error revealed whether a username exists | Same 401 message for both cases |
| JWT in localStorage is readable by XSS | Moved to HttpOnly, SameSite=Strict cookie |
| DB password in `application.yml` would be committed | Read from environment (`local-env.ps1`, git-ignored) |

## Limits of the AI assistance

- Suggestions were accepted only after the build, unit tests, Newman run and end-to-end script passed.
- Programming answers are graded manually by faculty. Automatic code execution would need a sandbox
  and was intentionally left out of scope.
