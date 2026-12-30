# End-to-end test of the case study through the API gateway:
#   Faculty creates a 60-question, 60-minute exam; a student takes it; MCQs are graded
#   automatically; the result arrives in result-service via Kafka; notifications are created.
# Also checks 401 / 403 security behaviour.
#   Usage: .\scripts\e2e-case-study.ps1 [-Gateway http://localhost:9000] [-AdminPassword Admin@123]
param(
    [string]$Gateway = "http://localhost:9000",
    [string]$AdminPassword = "Admin@123"
)
$ErrorActionPreference = "Stop"
$script:failures = 0

function Check($name, [bool]$ok, $detail = "") {
    if ($ok) { Write-Host "  PASS  $name" -ForegroundColor Green }
    else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:failures++ }
}

function Api($method, $path, $body = $null, $token = $null) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $params = @{ Method = $method; Uri = "$Gateway$path"; Headers = $headers; ContentType = "application/json" }
    if ($null -ne $body) { $params.Body = ($body | ConvertTo-Json -Depth 10 -Compress) }
    # Assign first: Windows PowerShell 5.1 returns JSON arrays as one object unless they are re-enumerated.
    $response = Invoke-RestMethod @params
    return $response
}

function Status($method, $path, $body = $null, $token = $null) {
    try { Api $method $path $body $token | Out-Null; return 200 }
    catch { return [int]$_.Exception.Response.StatusCode }
}

$run = Get-Date -Format "HHmmss"
Write-Host "== 1. Authentication" -ForegroundColor Cyan
$admin = Api POST "/api/auth/login" @{ username = "admin"; password = $AdminPassword }
Check "admin login returns JWT" ($admin.token -and $admin.role -eq "ADMIN")

$facName = "faculty$run"
Api POST "/api/auth/users" @{ username = $facName; email = "$facName@exam.local"; password = "Faculty@123"; fullName = "Dr. Faculty $run"; role = "FACULTY" } $admin.token | Out-Null
$fac = Api POST "/api/auth/login" @{ username = $facName; password = "Faculty@123" }
Check "faculty created by admin and logged in" ($fac.role -eq "FACULTY")

$stuName = "student$run"
$reg = Api POST "/api/auth/register" @{ username = $stuName; email = "$stuName@exam.local"; password = "Student@123"; fullName = "Student $run" }
Check "student self-registration creates STUDENT" ($reg.role -eq "STUDENT")
$stu = Api POST "/api/auth/login" @{ username = $stuName; password = "Student@123" }

Write-Host "== 2. Security" -ForegroundColor Cyan
Check "no token -> 401" ((Status GET "/api/questions") -eq 401)
Check "invalid token -> 401" ((Status GET "/api/questions" $null "not.a.jwt") -eq 401)
Check "wrong password -> 401" ((Status POST "/api/auth/login" @{ username = $stuName; password = "nope" }) -eq 401)
Check "student on question bank -> 403" ((Status GET "/api/questions" $null $stu.token) -eq 403)
Check "student creating exam -> 403" ((Status POST "/api/exams" @{ title = "x"; subject = "x"; durationMinutes = 10; questionIds = @(1) } $stu.token) -eq 403)
Check "faculty creating users -> 403" ((Status POST "/api/auth/users" @{ username = "zz$run"; email = "zz$run@x.com"; password = "Secret@123"; fullName = "z"; role = "ADMIN" } $fac.token) -eq 403)
Check "internal endpoint hidden by gateway" ((Status GET "/internal/exams/1/full" $null $admin.token) -eq 404)

Write-Host "== 3. Question bank: 60 MCQs" -ForegroundColor Cyan
$subject = "Java-$run"
$ids = @()
$letters = "A", "B", "C", "D"
for ($i = 1; $i -le 60; $i++) {
    $q = Api POST "/api/questions" @{
        type = "MCQ"; subject = $subject; topic = "Core"; difficulty = "MEDIUM"; marks = 1
        text = "Question $i : which option is correct?"; optionA = "Option A"; optionB = "Option B"; optionC = "Option C"; optionD = "Option D"
        correctOption = $letters[$i % 4]
    } $fac.token
    $ids += $q.id
}
Check "60 questions created" ($ids.Count -eq 60)
$prog = Api POST "/api/questions" @{ type = "PROGRAMMING"; subject = "$subject-prog"; difficulty = "HARD"; marks = 10; text = "Reverse a string"; sampleInput = "abc"; sampleOutput = "cba" } $fac.token
Check "programming question created" ($prog.type -eq "PROGRAMMING")
Check "invalid question -> 400" ((Status POST "/api/questions" @{ type = "MCQ"; subject = ""; difficulty = "EASY"; text = "x"; marks = 0 } $fac.token) -eq 400)

Write-Host "== 4. Exam creation and scheduling" -ForegroundColor Cyan
$exam = Api POST "/api/exams" @{ title = "Java Final $run"; subject = $subject; durationMinutes = 60; questionIds = $ids } $fac.token
Check "exam has 60 questions" ($exam.questions.Count -eq 60)
Check "exam is 60 minutes, 60 marks, DRAFT" ($exam.exam.durationMinutes -eq 60 -and $exam.exam.totalMarks -eq 60 -and $exam.exam.status -eq "DRAFT")
$examId = $exam.exam.id
Check "student cannot see draft exam" ((Status GET "/api/exams/$examId" $null $stu.token) -eq 404)
$start = (Get-Date).AddMinutes(-1).ToString("yyyy-MM-ddTHH:mm:ss")
$end = (Get-Date).AddMinutes(120).ToString("yyyy-MM-ddTHH:mm:ss")
Check "window shorter than duration -> 400" ((Status PUT "/api/exams/$examId/schedule" @{ startTime = $start; endTime = (Get-Date).AddMinutes(10).ToString("yyyy-MM-ddTHH:mm:ss") } $fac.token) -eq 400)
$sched = Api PUT "/api/exams/$examId/schedule" @{ startTime = $start; endTime = $end } $fac.token
Check "exam scheduled" ($sched.status -eq "SCHEDULED")

Write-Host "== 5. Online examination with timer" -ForegroundColor Cyan
$attempt = Api POST "/api/assessments/start/$examId" $null $stu.token
Check "attempt started with 60 questions" ($attempt.questions.Count -eq 60)
Check "timer ~60 minutes" ($attempt.remainingSeconds -gt 3500 -and $attempt.remainingSeconds -le 3600) "remaining=$($attempt.remainingSeconds)"
$json = $attempt | ConvertTo-Json -Depth 10
Check "answer key not sent to student" (-not ($json -match "correctOption"))
$again = Api POST "/api/assessments/start/$examId" $null $stu.token
Check "restart resumes same attempt" ($again.attemptId -eq $attempt.attemptId)

# Answer 45 correctly, 10 wrong, 5 unanswered -> expect 45/60
$byPos = $attempt.questions | Sort-Object position
for ($i = 0; $i -lt 55; $i++) {
    $correct = $letters[($i + 1) % 4]
    $choice = if ($i -lt 45) { $correct } else { $letters[($i + 2) % 4] }
    Api PUT "/api/assessments/attempts/$($attempt.attemptId)/answers" @{ examQuestionId = $byPos[$i].id; selectedOption = $choice } $stu.token | Out-Null
}
Check "invalid option -> 400" ((Status PUT "/api/assessments/attempts/$($attempt.attemptId)/answers" @{ examQuestionId = $byPos[0].id; selectedOption = "Z" } $stu.token) -eq 400)
$other = Api POST "/api/auth/register" @{ username = "other$run"; email = "other$run@exam.local"; password = "Student@123"; fullName = "Other" }
$otherTok = (Api POST "/api/auth/login" @{ username = "other$run"; password = "Student@123" }).token
Check "another student cannot submit this attempt -> 403" ((Status POST "/api/assessments/attempts/$($attempt.attemptId)/submit" $null $otherTok) -eq 403)

Write-Host "== 6. Automatic evaluation" -ForegroundColor Cyan
$submitted = Api POST "/api/assessments/attempts/$($attempt.attemptId)/submit" $null $stu.token
Check "submitted and auto-graded 45/60" ($submitted.status -eq "SUBMITTED" -and $submitted.score -eq 45 -and $submitted.totalMarks -eq 60) "got $($submitted.score)/$($submitted.totalMarks)"
Check "answers rejected after submit -> 409" ((Status PUT "/api/assessments/attempts/$($attempt.attemptId)/answers" @{ examQuestionId = $byPos[59].id; selectedOption = "A" } $stu.token) -eq 409)

Write-Host "== 7. Result generation via Kafka" -ForegroundColor Cyan
$result = $null
for ($t = 0; $t -lt 20 -and -not $result; $t++) {
    Start-Sleep -Seconds 1
    $result = Api GET "/api/results/me" $null $stu.token | Where-Object { $_.examId -eq $examId }
}
Check "result stored by result-service (Kafka consumer)" ($null -ne $result)
if ($result) {
    Check "75%, grade B, passed" ($result.percentage -eq 75 -and $result.grade -eq "B" -and $result.passed) "got $($result.percentage) $($result.grade)"
}
Check "student cannot read another student's results -> 403" ((Status GET "/api/results/student/1" $null $stu.token) -eq 403)

Write-Host "== 8. Analytics" -ForegroundColor Cyan
$ea = Api GET "/api/results/analytics/exam/$examId" $null $fac.token
Check "exam analytics: 1 attempt, avg 45" ($ea.attempts -eq 1 -and $ea.averageScore -eq 45)
$sa = Api GET "/api/results/analytics/student/$($stu.userId)" $null $stu.token
Check "student analytics trend" ($sa.examsTaken -ge 1 -and $sa.trend.Count -ge 1)

Write-Host "== 9. Notifications (Kafka consumers)" -ForegroundColor Cyan
$notes = @()
for ($t = 0; $t -lt 15; $t++) {
    $notes = @(Api GET "/api/notifications/me" $null $stu.token)
    if (($notes | Where-Object type -eq "RESULT") -and ($notes | Where-Object type -eq "WELCOME")) { break }
    Start-Sleep -Seconds 1
}
Check "welcome notification (user-registered)" ([bool]($notes | Where-Object type -eq "WELCOME"))
Check "exam scheduled notification (exam-scheduled)" ([bool]($notes | Where-Object { $_.type -eq "EXAM_SCHEDULED" -and $_.title -match $run }))
Check "result notification (result-published)" ([bool]($notes | Where-Object { $_.type -eq "RESULT" -and $_.title -match $run }))

Write-Host ""
if ($script:failures -eq 0) { Write-Host "ALL CHECKS PASSED" -ForegroundColor Green; exit 0 }
else { Write-Host "$($script:failures) CHECK(S) FAILED" -ForegroundColor Red; exit 1 }
