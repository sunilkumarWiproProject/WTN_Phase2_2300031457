# 2. Database Design

Each microservice owns its own MySQL database. Services never read another service's tables;
they exchange data through REST (Feign) or Kafka events. Ids that point to another service's data
(for example `attempts.exam_id`) are therefore plain columns, not foreign keys.

Full DDL: [`database/schema.sql`](../database/schema.sql). Sample data: [`database/sample-data.sql`](../database/sample-data.sql).

## Entity relationship diagram

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar role "ADMIN | FACULTY | STUDENT"
        varchar status "ACTIVE | PENDING | REJECTED"
        datetime created_at
        varchar reviewed_by
        datetime reviewed_at
    }

    QUESTIONS {
        bigint id PK
        varchar type "MCQ | PROGRAMMING"
        varchar subject
        varchar topic
        varchar difficulty "EASY | MEDIUM | HARD"
        varchar text
        int marks
        varchar option_a
        varchar option_b
        varchar option_c
        varchar option_d
        varchar correct_option "A-D"
        varchar sample_input
        varchar sample_output
        varchar created_by
    }

    EXAMS {
        bigint id PK
        varchar title
        varchar subject
        int duration_minutes
        datetime start_time
        datetime end_time
        int total_marks
        varchar status "DRAFT | SCHEDULED"
        varchar created_by
    }
    EXAM_QUESTIONS {
        bigint id PK
        bigint exam_id FK
        bigint question_id "ref question_db"
        varchar type
        varchar text
        int marks
        varchar correct_option
        int position
    }
    EXAMS ||--|{ EXAM_QUESTIONS : contains

    ATTEMPTS {
        bigint id PK
        bigint exam_id "ref exam_db"
        bigint student_id "ref auth_db"
        datetime started_at
        datetime deadline
        datetime submitted_at
        varchar status "IN_PROGRESS | SUBMITTED | AUTO_SUBMITTED"
        int score
        int total_marks
        bit pending_review
    }
    ATTEMPT_ANSWERS {
        bigint id PK
        bigint attempt_id FK
        bigint exam_question_id "ref exam_questions"
        varchar selected_option
        varchar code_answer
        int max_marks
        int marks_awarded "NULL = awaiting review"
    }
    ATTEMPTS ||--|{ ATTEMPT_ANSWERS : has

    RESULTS {
        bigint id PK
        bigint attempt_id UK
        bigint exam_id
        bigint student_id
        int score
        int total_marks
        double percentage
        varchar grade
        bit passed
        bit pending_review
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id
        varchar target_role
        varchar type
        varchar title
        varchar message
        datetime created_at
    }
```

## Tables by service

| Database | Table | Purpose | Important constraints |
|----------|-------|---------|-----------------------|
| auth_db | users | Accounts and roles | unique `username`, unique `email`, BCrypt `password_hash` |
| question_db | questions | Question bank (MCQ + programming) | index on `(subject, type, difficulty)` |
| exam_db | exams | Exam definition and schedule | `status` DRAFT/SCHEDULED |
| exam_db | exam_questions | Snapshot of each question in an exam | FK `exam_id` ON DELETE CASCADE |
| assessment_db | attempts | One student's sitting of one exam | unique `(exam_id, student_id)`: one attempt per student; index `(status, deadline)` for the auto-submit job |
| assessment_db | attempt_answers | Answers and marks per question | unique `(attempt_id, exam_question_id)` |
| result_db | results | Final result per attempt | unique `attempt_id` (idempotent Kafka consumer) |
| notification_db | notifications | In-app notifications (+ logged emails) | indexes on `user_id`, `target_role` |

## Grading rules

| Percentage | Grade |
|-----------|-------|
| 90 and above | A+ |
| 80 - 89.99 | A |
| 70 - 79.99 | B |
| 60 - 69.99 | C |
| 50 - 59.99 | D |
| 40 - 49.99 | E |
| below 40 | F |

Pass mark: 40 % (configurable with `app.result.pass-percentage`).

## How the schema is created

- `database/schema.sql` is the reference schema. Run it once: `mysql -u root -p < database/schema.sql`.
- The services also run Hibernate `ddl-auto: update`, so they create or extend missing tables at startup.
  For production, switch to `validate` and manage changes with Flyway or Liquibase.
