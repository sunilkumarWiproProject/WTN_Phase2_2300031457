# Postman collection: all 60 requests

File: [`postman/Online-Exam-System.postman_collection.json`](../postman/Online-Exam-System.postman_collection.json)

**How to run**

1. Postman → **Import** → choose the file above.
2. Click the collection → **Variables** → set `adminPassword` (Current value) to your admin password → **Save**.
3. Collection → **Run** → keep all folders selected, in order → **Run**.

Folder 1 must run first: it logs in and stores the tokens and ids that later requests use
(`{{adminToken}}`, `{{examId}}`, `{{attemptId}}`, ...). `{{baseUrl}}` is `http://localhost:9000` (the API gateway);
`{{run}}` is a random suffix so every run creates fresh users and questions.
"Expected status" is the status the request's test asserts; the Tests column is the number of `pm.test` checks.

Collection: **Online Examination and Assessment System**: 60 requests, 89 test assertions.

| # | Folder | Request | Method | URL (after `{{baseUrl}}`) | Expected status | Tests |
|---|--------|---------|--------|---------------------------|-----------------|-------|
| 1 | Auth | Login as admin | `POST` | `/api/auth/login` | 200 | 3 |
| 2 | Auth | Admin creates faculty account | `POST` | `/api/auth/users` | 201 | 3 |
| 3 | Auth | Login as faculty | `POST` | `/api/auth/login` | 200 | 1 |
| 4 | Auth | Student self-registration | `POST` | `/api/auth/register` | 201 | 2 |
| 5 | Auth | Register duplicate username (409) | `POST` | `/api/auth/register` | 409 | 1 |
| 6 | Auth | Register with invalid data (400) | `POST` | `/api/auth/register` | 400 | 2 |
| 7 | Auth | Login as student | `POST` | `/api/auth/login` | 200 | 1 |
| 8 | Auth | Current user (me) | `GET` | `/api/auth/me` | 200 | 2 |
| 9 | Auth | List users (admin) | `GET` | `/api/auth/users` | 200 | 2 |
| 10 | Faculty self-registration and admin approval | Faculty self-registers (PENDING) | `POST` | `/api/auth/register` | 201 | 2 |
| 11 | Faculty self-registration and admin approval | Login before approval (403) | `POST` | `/api/auth/login` | 403 | 2 |
| 12 | Faculty self-registration and admin approval | Self-register as ADMIN (400) | `POST` | `/api/auth/register` | 400 | 1 |
| 13 | Faculty self-registration and admin approval | Pending approvals (admin) | `GET` | `/api/auth/users/pending` | 200 | 2 |
| 14 | Faculty self-registration and admin approval | Approve faculty (admin) | `PUT` | `/api/auth/users/{{pendingFacultyId}}/approve` | 200 | 2 |
| 15 | Faculty self-registration and admin approval | Login after approval (200) | `POST` | `/api/auth/login` | 200 | 2 |
| 16 | Security (unauthorized and forbidden) | No token (401) | `GET` | `/api/exams` | 401 | 1 |
| 17 | Security (unauthorized and forbidden) | Tampered token (401) | `GET` | `/api/exams` | 401 | 1 |
| 18 | Security (unauthorized and forbidden) | Wrong password (401) | `POST` | `/api/auth/login` | 401 | 1 |
| 19 | Security (unauthorized and forbidden) | Student opens question bank (403) | `GET` | `/api/questions` | 403 | 1 |
| 20 | Security (unauthorized and forbidden) | Student creates exam (403) | `POST` | `/api/exams` | 403 | 1 |
| 21 | Security (unauthorized and forbidden) | Faculty creates admin (403) | `POST` | `/api/auth/users` | 403 | 1 |
| 22 | Security (unauthorized and forbidden) | Malformed JSON body (400, not 401) | `POST` | `/api/auth/register` | 400 | 2 |
| 23 | Security (unauthorized and forbidden) | Internal endpoint via gateway (404) | `GET` | `/internal/exams/1/full` | 404 | 1 |
| 24 | Question bank | Create MCQ question | `POST` | `/api/questions` | 201 | 2 |
| 25 | Question bank | Create programming question | `POST` | `/api/questions` | 201 | 1 |
| 26 | Question bank | Create MCQ without options (400) | `POST` | `/api/questions` | 400 | 1 |
| 27 | Question bank | Search questions by subject | `GET` | `/api/questions?subject=Java-{{run}}` | 200 | 2 |
| 28 | Question bank | Get question by id | `GET` | `/api/questions/{{questionId}}` | 200 | 1 |
| 29 | Question bank | Update question | `PUT` | `/api/questions/{{questionId}}` | 200 | 2 |
| 30 | Question bank | List subjects | `GET` | `/api/questions/subjects` | 200 (content checked) | 1 |
| 31 | Question bank | Create then delete a question | `POST` | `/api/questions` | 201 | 1 |
| 32 | Question bank | Delete question | `DELETE` | `/api/questions/{{tempQuestionId}}` | 204 | 1 |
| 33 | Exams | Create exam from question ids | `POST` | `/api/exams` | 201 | 2 |
| 34 | Exams | Create exam with unknown question (400) | `POST` | `/api/exams` | 400 | 1 |
| 35 | Exams | Schedule exam (window opens now) | `PUT` | `/api/exams/{{examId}}/schedule` | 200 | 2 |
| 36 | Exams | List exams (student sees scheduled only) | `GET` | `/api/exams` | 200 | 2 |
| 37 | Exams | Get exam summary | `GET` | `/api/exams/{{examId}}` | 200 | 1 |
| 38 | Exams | Exam detail with answer key (faculty) | `GET` | `/api/exams/{{examId}}/detail` | 200 | 1 |
| 39 | Exams | Exam detail as student (403) | `GET` | `/api/exams/{{examId}}/detail` | 403 | 1 |
| 40 | Online exam and auto evaluation | Start exam (timer starts) | `POST` | `/api/assessments/start/{{examId}}` | 200 | 3 |
| 41 | Online exam and auto evaluation | Save MCQ answer | `PUT` | `/api/assessments/attempts/{{attemptId}}/answers` | 204 | 1 |
| 42 | Online exam and auto evaluation | Save programming answer | `PUT` | `/api/assessments/attempts/{{attemptId}}/answers` | 204 | 1 |
| 43 | Online exam and auto evaluation | Resume attempt | `GET` | `/api/assessments/attempts/{{attemptId}}` | 200 | 2 |
| 44 | Online exam and auto evaluation | Submit exam (automatic evaluation) | `POST` | `/api/assessments/attempts/{{attemptId}}/submit` | 200 | 3 |
| 45 | Online exam and auto evaluation | Answer after submit (409) | `PUT` | `/api/assessments/attempts/{{attemptId}}/answers` | 409 | 1 |
| 46 | Online exam and auto evaluation | My attempts | `GET` | `/api/assessments/my` | 200 | 1 |
| 47 | Online exam and auto evaluation | Attempts for exam (faculty) | `GET` | `/api/assessments/exam/{{examId}}/attempts` | 200 | 2 |
| 48 | Online exam and auto evaluation | Review attempt (faculty) | `GET` | `/api/assessments/attempts/{{attemptId}}/review` | 200 | 2 |
| 49 | Online exam and auto evaluation | Grade programming answer (faculty) | `PUT` | `/api/assessments/attempts/{{attemptId}}/grade` | 200 | 2 |
| 50 | Online exam and auto evaluation | Grade above maximum (400) | `PUT` | `/api/assessments/attempts/{{attemptId}}/grade` | 400 | 1 |
| 51 | Results and analytics (via Kafka) | My results | `GET` | `/api/results/me` | 200 | 2 |
| 52 | Results and analytics (via Kafka) | Exam results with rank (faculty) | `GET` | `/api/results/exam/{{examId}}` | 200 | 2 |
| 53 | Results and analytics (via Kafka) | Exam analytics (faculty) | `GET` | `/api/results/analytics/exam/{{examId}}` | 200 | 2 |
| 54 | Results and analytics (via Kafka) | Student performance analytics | `GET` | `/api/results/analytics/student/{{studentId}}` | 200 | 2 |
| 55 | Results and analytics (via Kafka) | Another student's results (403) | `GET` | `/api/results/student/1` | 403 | 1 |
| 56 | Notifications (via Kafka) | My notifications | `GET` | `/api/notifications/me` | 200 | 2 |
| 57 | Health and circuit breakers (direct to services) | Exam service health | `GET` | `http://localhost:8083/actuator/health` | info only | 0 |
| 58 | Health and circuit breakers (direct to services) | Exam service circuit breakers | `GET` | `http://localhost:8083/actuator/circuitbreakers` | info only | 0 |
| 59 | Health and circuit breakers (direct to services) | Assessment service circuit breakers | `GET` | `http://localhost:8084/actuator/circuitbreakers` | info only | 0 |
| 60 | Health and circuit breakers (direct to services) | Eureka registered apps | `GET` | `http://localhost:8761/eureka/apps` | info only | 0 |

To print this table again after changing the collection: `node scripts/list-postman-requests.js`.

> Running the collection creates test users, questions and exams. Afterwards restore a clean state with
> `database/reset-data.sql` (the admin account and its password are kept).
