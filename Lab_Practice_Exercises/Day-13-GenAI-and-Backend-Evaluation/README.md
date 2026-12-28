# Student Management Microservices

Spring Boot 3.2 / Spring Cloud 2023.0 / Java 17.

| Component | Port | Purpose |
|-----------|------|---------|
| eureka-server | 8761 | Service discovery |
| api-gateway | 8080 | Single entry point, routing, circuit breaker with fallback |
| student-service | 8081 | Student registration, DB `student_db`, publishes `student-registered` |
| course-service | 8082 | Course management, DB `course_db`, consumes `student-registered` |
| marks-service | 8083 | Marks, DB `marks_db`, calls student and course services via Feign with Resilience4J, publishes `marks-published` |

## Architecture

```mermaid
flowchart LR
    Client[Client / Postman] --> GW[API Gateway :8080<br/>Resilience4J circuit breakers]
    GW --> SS[Student Service :8081]
    GW --> CS[Course Service :8082]
    GW --> MS[Marks Service :8083]
    MS -- Feign + Resilience4J --> SS
    MS -- Feign + Resilience4J --> CS
    SS --> DB1[(student_db)]
    CS --> DB2[(course_db)]
    MS --> DB3[(marks_db)]
    SS -- student-registered --> K{{Kafka}}
    K -- student-registered --> CS
    MS -- marks-published --> K
    EU[Eureka Server :8761]
    GW -.register / lookup.-> EU
    SS -.-> EU
    CS -.-> EU
    MS -.-> EU
```

## Run

1. Start MySQL and Kafka: `docker compose up -d` (user `root`, password `root`). Or use your own and set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `KAFKA_SERVERS`.
2. Build and test: `mvn clean verify`
3. Start in this order, each in its own terminal:
   `mvn -pl eureka-server spring-boot:run`, then student-service, course-service, marks-service, api-gateway.
4. Optional sample data: run `database/schema.sql`, then `database/sample-data.sql` (the services also create tables themselves).
5. Import `postman/student-management.postman_collection.json` and call the gateway on port 8080.

## Swagger UI

- http://localhost:8081/swagger-ui.html (students)
- http://localhost:8082/swagger-ui.html (courses)
- http://localhost:8083/swagger-ui.html (marks)

## Resilience4J behavior

- Marks service validates the student and course through Feign. If a service times out or is down, the circuit opens after 5 calls with 50% failures, and marks creation returns 503. A 404 from a service is not counted as a failure and returns 404.
- The gateway wraps each route in a circuit breaker and forwards to `/fallback/{service}` (503) when open.
- Circuit state: http://localhost:8083/actuator/circuitbreakers and http://localhost:8080/actuator/circuitbreakers

## Kafka

- `student-registered`: produced by student-service, consumed (logged) by course-service.
- `marks-published`: produced by marks-service on create and update.
- If Kafka is down, the main operation still succeeds and the failure is logged.

## Screenshots

Eureka dashboard with all services registered:

![Eureka dashboard](docs/screenshots/eureka-dashboard.png)

Swagger UI of the student service:

![Swagger UI](docs/screenshots/swagger-ui-student-service.png)

Registering a student through Swagger (201 Created):

![Register student](docs/screenshots/swagger-register-student-201.png)

## Submission contents

Source code (this repo), Postman collection (`postman/`), database scripts (`database/`), architecture diagram (above), GenAI exercises 1-4 (`docs/genai-exercises.md`).
For GitHub: `git init`, `git add .`, `git commit`, then push to a new repository.
