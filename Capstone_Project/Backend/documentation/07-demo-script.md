# 7. Final Demonstration Script and Screenshot Checklist

Allow about 20 minutes. Prepare before the session:

```powershell
cd capstone-project
.\start-all.ps1                 # Kafka + all services (wait ~2 minutes)
cd frontend; npm run dev        # http://localhost:5173
```

The database starts clean: the only account is `admin / Admin@123`. Everything else is created live
during the demo, through the application itself (see "Live run" below).
To return to this clean state afterwards, run `database/reset-data.sql` (MySQL Workbench: File → Open SQL Script → execute;
PowerShell: `Get-Content database\reset-data.sql | mysql -u root -p`). Back up first. The admin keeps its current password.

| # | Evaluation item | What to show | Screenshot file |
|---|-----------------|--------------|-----------------|
| 1 | Project introduction | README overview | - |
| 2 | Problem statement | `documentation/01-architecture.md`, case study paragraph | - |
| 3 | Architecture diagram | Mermaid diagram in `01-architecture.md` (renders on GitHub) | `01-architecture.png` |
| 4 | Database design | ER diagram in `02-database-design.md`; MySQL Workbench showing the six `*_db` schemas | `02-databases.png` |
| 5 | Frontend application | Login → Register a student → Student dashboard | `03-login.png`, `04-register-validation.png`, `05-student-dashboard.png` |
| | | Faculty: Question Bank (add MCQ and programming question) | `06-question-bank.png` |
| | | Faculty: Create exam (60 questions, 60 minutes) → Schedule | `07-create-exam.png`, `08-schedule.png` |
| | | Student: take exam, timer counting down, question palette | `09-exam-timer.png` |
| | | Submit → score shown immediately | `10-score.png` |
| | | Faculty: Results, ranking, grade distribution, review and grade a programming answer | `11-results-analytics.png`, `12-grading.png` |
| 6 | Backend REST APIs | Postman collection, run folders 1-7 in the Collection Runner: 60 requests, 89 passing tests | `13-postman-runner.png` |
| 7 | Microservices communication | Eureka dashboard `http://localhost:8761` with 7 registered apps | `14-eureka.png` |
| 8 | JWT authentication | Postman "Login as admin" response (token + `Set-Cookie: HttpOnly`); browser DevTools → Application → Cookies shows `access_token` as HttpOnly; Local Storage empty | `15-jwt-cookie.png` |
| | | 401 (no token) and 403 (student on question bank) requests in Postman | `16-401-403.png` |
| 9 | Kafka integration | Kafka UI `http://localhost:8090` → topics → `exam-submitted` messages; notification-service log line `EMAIL to ...` | `17-kafka-ui.png` |
| 10 | Circuit breaker | Run `.\scripts\circuit-breaker-demo.ps1`: 503 in ~4 s for 5 calls, then 503 in under 100 ms (OPEN), other APIs 200, recovery | `18-circuit-breaker.png` |
| 11 | GitHub repository | Repository page, commit history | `19-github.png` |
| 12 | Testing and documentation | `mvn test` (73 tests), `npm test` (29 tests), `scripts\e2e-case-study.ps1` (34 checks) | `20-tests.png` |

Save screenshots in `documentation/screenshots/` with the file names above.

## Live run of the case study (5 minutes)

0. **Accounts.** Register a faculty member (Register → Faculty). Sign in as **admin** → Users → Approve.
   Register one or more students (Register → Student).
1. Sign in as the **faculty** → Question Bank → add questions (Save & add another) → Examinations → Create exam
   (60 questions, 60 minutes) → Schedule (Open now · 2 hours).
2. In a private window sign in as a **student** → Dashboard → Start. Point out:
   - timer counting down from 60:00 (turns amber at 5 minutes, red at 1 minute),
   - answers saved immediately ("All answers saved"); refresh the page and the answers and timer survive.
3. Answer some questions, Submit → score appears immediately (automatic evaluation).
4. Back as the faculty → Results → choose the exam → ranking, average, pass rate, grade distribution.
5. As the student → Results and Dashboard → result, performance trend and the "Result" notification from Kafka.

## Suggested talking points

- Why microservices: question bank, exam delivery and results scale and fail independently.
- Why Kafka for results: the student's submit does not wait for result calculation or notifications,
  and nothing is lost if result-service is down.
- Why the timer is enforced on the server.
- Why the JWT is in an HttpOnly cookie.
