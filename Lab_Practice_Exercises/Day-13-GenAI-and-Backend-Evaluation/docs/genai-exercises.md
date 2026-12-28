# GenAI Exercises 1-4

Each exercise records the prompt used and the result. The results were checked by reading the code and data in this repository. Nothing was executed (see the note at the end).

## Exercise 1: REST API test cases

**Prompt:** "Generate REST API test cases for a Spring Boot Student Registration service with POST/GET/PUT/DELETE on /api/students. Include positive, negative and edge cases."

| # | Request | Expected |
|---|---------|----------|
| 1 | POST /api/students `{firstName, lastName, valid email}` | 201, body has generated `id` |
| 2 | POST with an email that is already registered | 409 Conflict |
| 3 | POST with `email: "not-an-email"` | 400, message names the `email` field |
| 4 | POST with blank `firstName` | 400 |
| 5 | POST with empty body `{}` | 400, one message per missing field |
| 6 | POST with malformed JSON | 400 |
| 7 | GET /api/students | 200, JSON array (empty array when no data) |
| 8 | GET /api/students/{existing id} | 200 |
| 9 | GET /api/students/{unknown id} | 404 |
| 10 | GET /api/students/abc | 400 (type mismatch) |
| 11 | PUT /api/students/{id} changing only the last name | 200, email unchanged, no 409 |
| 12 | PUT changing the email to another student's email | 409 |
| 13 | DELETE /api/students/{id} | 204; a following GET returns 404 |
| 14 | DELETE unknown id | 404 |
| 15 | POST /api/marks for a student id that does not exist | 404 (marks service asks student service) |
| 16 | POST /api/marks with `score: 101` | 400 |
| 17 | POST /api/marks twice for the same student and course | second call 409 |
| 18 | POST /api/marks while student-service is stopped | 503 from the circuit breaker fallback |

**Review notes:** The first draft from the model lacked cases 11, 12, 15 and 18, which come from this project's own rules (duplicate checks and inter-service calls). I added them. Cases 1 to 4, 8, 9 and 13 are automated in `StudentControllerTest` and `StudentServiceTest`. The rest are in the Postman collection or are manual.

## Exercise 2: Explaining a Spring Boot exception

**Prompt:** "Explain this exception and give debugging steps."

```
org.springframework.dao.DataIntegrityViolationException: could not execute statement
Caused by: java.sql.SQLIntegrityConstraintViolationException: Duplicate entry 'asha@example.com' for key 'students.uk_students_email'
```

**Explanation:** MySQL rejected an INSERT because the `email` column has a unique constraint (`uk_students_email`) and a row with that value already exists. Hibernate reports it as `ConstraintViolationException`, and Spring translates it to `DataIntegrityViolationException`. The `existsByEmail` check in `StudentService.register` can pass for two concurrent requests, and then both inserts run and the second fails.

**Debugging steps:**
1. Read the innermost `Caused by`. It names the constraint (`uk_students_email`) and the value.
2. Run `SELECT * FROM students WHERE email = 'asha@example.com';` to see the existing row.
3. If the request is a legitimate first attempt, check for retries or double submits from the client or Postman.
4. If two requests raced, keep the unique constraint (it is the real guard) and catch `DataIntegrityViolationException` in the service or handler to return 409.
5. Set `logging.level.org.hibernate.SQL=DEBUG` to see the failing statement.

**Second example:** `feign.RetryableException ... No instances available for student-service` (or `UnknownHostException`) in marks-service.
Cause: Eureka has no registered instance named `student-service`. Check http://localhost:8761, confirm `spring.application.name`, confirm `eureka.client.service-url.defaultZone`, wait up to 30 seconds after startup for registry propagation, and confirm `spring-cloud-starter-loadbalancer` is on the classpath.

## Exercise 3: SQL queries and verification

**Prompt:** "Write MySQL queries over students, courses and marks for: average per student, top scorer per course, failing students, grade distribution, and courses with their number of marks."

All three databases live on one MySQL server, so cross-database joins work. Data is from `database/sample-data.sql`.

```sql
-- Q1 average score per student
SELECT s.id, CONCAT(s.first_name,' ',s.last_name) AS student, ROUND(AVG(m.score),1) AS avg_score
FROM student_db.students s
JOIN marks_db.marks m ON m.student_id = s.id
GROUP BY s.id, s.first_name, s.last_name
ORDER BY avg_score DESC;

-- Q2 top scorer per course
SELECT c.code, CONCAT(s.first_name,' ',s.last_name) AS student, m.score
FROM marks_db.marks m
JOIN course_db.courses c ON c.id = m.course_id
JOIN student_db.students s ON s.id = m.student_id
WHERE m.score = (SELECT MAX(m2.score) FROM marks_db.marks m2 WHERE m2.course_id = m.course_id);

-- Q3 failing results
SELECT s.email, c.code, m.score
FROM marks_db.marks m
JOIN student_db.students s ON s.id = m.student_id
JOIN course_db.courses c ON c.id = m.course_id
WHERE m.grade = 'F';

-- Q4 grade distribution
SELECT grade, COUNT(*) AS total FROM marks_db.marks GROUP BY grade ORDER BY grade;

-- Q5 courses with number of recorded marks (including courses with none)
SELECT c.code, COUNT(m.id) AS marks_count
FROM course_db.courses c
LEFT JOIN marks_db.marks m ON m.course_id = c.id
GROUP BY c.id, c.code
ORDER BY c.code;
```

**Verification by hand against the sample data** (not run on a database):

| Query | Expected result | Working |
|-------|-----------------|---------|
| Q1 | Asha 85.0, Ravi 70.0, Meena 67.0 | Asha (92+78)/2, Ravi (85+55)/2, Meena 67 |
| Q2 | CS101 Asha 92; MA101 Asha 78; PH101 Ravi 55 | Max per course over the 5 rows |
| Q3 | ravi@example.com, PH101, 55 | Only the row with grade F |
| Q4 | A 1, B 1, C 1, D 1, F 1 | One row per grade |
| Q5 | CS101 3, MA101 1, PH101 1 | 3 marks for course 1, 1 for course 2, 1 for course 3 |

**Corrections to the model's first answer:** it joined with comma syntax and used non-aggregated columns in `GROUP BY`, which fails under MySQL's default `ONLY_FULL_GROUP_BY`. It also used an INNER JOIN in Q5, which would hide courses without marks. Both were fixed above. Please run these on your MySQL to confirm.

## Exercise 4: Reviewing a service class

**Prompt:** "Review this Spring Boot service class (`StudentService`) and list possible improvements."

Findings kept after checking them against the code:

1. **Race on the duplicate email check.** `existsByEmail` followed by `save` is not atomic. The unique index protects the data, but the caller then gets a 500. Fix: also catch `DataIntegrityViolationException` and map it to 409.
2. **Entity returned from the controller.** The API exposes the JPA entity. A response DTO would decouple the API from the schema.
3. **`findAll()` is unbounded.** Add `Pageable` before the table grows.
4. **Event published before commit.** `publish` runs inside the transaction. If the commit fails, a "registered" event has already gone out. Fix: use `@TransactionalEventListener(phase = AFTER_COMMIT)` or the outbox pattern.
5. **Kafka send failures are only logged.** This keeps registration available, and the event is lost. The outbox pattern in item 4 also solves this.
6. **Update checks email twice** (`findById`, then `existsByEmail`). It is correct, but item 1's constraint handling would make the pre-check optional.

Items 1 to 5 are listed as future improvements and were left out of the code on purpose, to keep the mini-project scope small.

## Note on verification

The machine used to prepare this submission has no JDK, Maven, Docker or MySQL, so the code, tests and SQL were not compiled or run. Run `mvn clean verify` in `student-management/` to execute all unit tests.
