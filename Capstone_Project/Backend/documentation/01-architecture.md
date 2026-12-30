# 1. Project Introduction and System Architecture

## Problem statement

Build an online examination platform where administrators and faculty create question banks,
schedule examinations and evaluate student performance.

**Case study:** Faculty creates a 60-question examination with a 60-minute duration. Students attend the
examination, and the system automatically evaluates objective questions and generates results.

## Functional modules and where they live

| # | Module | Implemented in |
|---|--------|----------------|
| 1 | Student and Faculty Authentication | auth-service, api-gateway, common (JWT + Spring Security) |
| 2 | Question Bank Management | question-service |
| 3 | MCQ and Programming Question Management | question-service (`type = MCQ / PROGRAMMING`) |
| 4 | Examination Creation and Scheduling | exam-service |
| 5 | Online Examination with Timer | assessment-service + frontend `TakeExamPage` |
| 6 | Automatic Answer Evaluation | assessment-service (`Evaluator`) |
| 7 | Result Generation | result-service (Kafka consumer of `exam-submitted`) |
| 8 | Student Performance Analytics | result-service analytics endpoints + dashboards |

## Architecture diagram

```mermaid
flowchart LR
    U[Browser<br/>React SPA :5173] -->|/api/** + HttpOnly JWT cookie| G[API Gateway<br/>Spring Cloud Gateway :9000]
    P[Postman / API client] -->|Bearer JWT| G

    G -->|lb://| AUTH[auth-service :8081]
    G -->|lb://| Q[question-service :8082]
    G -->|lb://| E[exam-service :8083]
    G -->|lb://| A[assessment-service :8084]
    G -->|lb://| R[result-service :8085]
    G -->|lb://| N[notification-service :8086]

    E -- "Feign + Resilience4j<br/>/internal/questions/*" --> Q
    A -- "Feign + Resilience4j<br/>/internal/exams/{id}/full" --> E

    AUTH -. user-registered .-> K[(Kafka)]
    E -. exam-scheduled .-> K
    A -. exam-submitted .-> K
    K -. exam-submitted .-> R
    R -. result-published .-> K
    K -. user-registered / exam-scheduled / result-published .-> N

    AUTH --- D1[(auth_db)]
    Q --- D2[(question_db)]
    E --- D3[(exam_db)]
    A --- D4[(assessment_db)]
    R --- D5[(result_db)]
    N --- D6[(notification_db)]

    EU[Eureka Server :8761]
    G & AUTH & Q & E & A & R & N -. register / discover .-> EU
```

A plain-text version for slides:

```
                         +--------------------+
  React SPA (5173) ----> |  API Gateway 9000  | <---- Postman
   HttpOnly cookie       |  JWT check, routes |       Bearer token
                         +---------+----------+
                                   | lb:// (Eureka 8761)
   +-----------+-----------+-------+------+-------------+----------------+
   |           |           |              |             |                |
 auth 8081  question 8082  exam 8083  assessment 8084  result 8085  notification 8086
   |           ^    Feign+CB  |  ^   Feign+CB  |           ^               ^
   |           +--------------+  +-------------+           |               |
   |                                                        |               |
   +--- user-registered ---> [ Kafka ] <--- exam-scheduled (exam)           |
                              |  ^   <--- exam-submitted (assessment)       |
                              |  +------- result-published (result)         |
                              +--> result-service, notification-service ----+
   Each service owns one MySQL database (auth_db, question_db, exam_db, ...)
```

## Key design decisions

| Decision | Reason |
|----------|--------|
| Database per service | Services stay independently deployable; no cross-service joins. |
| Exam stores a **snapshot** of each question | Editing the bank later never changes an exam students already took. |
| Server-side deadline (`min(start + duration, window end)`) | The client timer is only a display; a modified browser clock cannot extend the exam. |
| Scheduled auto-submit job | Attempts whose time ran out are graded even if the student closed the browser. |
| Results produced from a Kafka event | Assessment does not depend on result-service being up; results catch up when it returns. |
| Idempotent result upsert (unique `attempt_id`) | Kafka "at least once" redelivery never creates duplicate results. |
| `/internal/**` endpoints with a shared service key | Answer keys are only reachable service-to-service; the gateway returns 404 for `/internal/**`. |
| JWT verified at gateway **and** in each service | Defence in depth: a service reached directly still rejects bad tokens. |
| HttpOnly + SameSite=Strict cookie for the browser | JavaScript cannot read the token (XSS-safe), and cross-site requests do not carry it (CSRF). |

## Technology stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite, React Router, Axios, Vitest + Testing Library |
| Backend | Java 17, Spring Boot 3.2, Spring Data JPA, Spring Security, Bean Validation |
| Microservices | Spring Cloud 2023: Netflix Eureka, Spring Cloud Gateway, OpenFeign, Resilience4j |
| Messaging | Apache Kafka 3.8 (KRaft, Docker), Spring Kafka |
| Database | MySQL 8 (one schema per service) |
| Security | JWT (JJWT 0.12, HMAC-SHA), BCrypt password hashing, role-based `@PreAuthorize` |
| Testing | JUnit 5, Mockito, Spring MockMvc, H2, Postman/Newman, PowerShell end-to-end script |

## Ports

| Component | Port |
|-----------|------|
| React dev server | 5173 |
| API Gateway | 9000 |
| Eureka | 8761 |
| auth / question / exam / assessment / result / notification | 8081 / 8082 / 8083 / 8084 / 8085 / 8086 |
| Kafka / Kafka UI | 9092 / 8090 |
| MySQL | 3306 |

The gateway uses 9000 rather than 8080 because 8080 was already taken on the development machine.
Override with the `GATEWAY_PORT` environment variable.
