# Loads demo data through the real REST APIs (so every validation rule is applied):
#   - faculty account  faculty1 / Faculty@123
#   - student accounts student1, student2, student3 / Student@123
#   - 60 Java MCQs + 2 programming questions in subject "Java Programming"
#   - "Java Final Examination": 60 MCQs, 60 minutes, open from now for 3 hours
# Safe to run more than once: existing accounts are reused, questions are only added if the subject is empty.
param([string]$Gateway = "http://localhost:9000", [string]$AdminPassword = "Admin@123")
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$subject = "Java Programming"

function Post($path, $body, $token) {
    $h = @{}; if ($token) { $h.Authorization = "Bearer $token" }
    $r = Invoke-RestMethod -Method Post -Uri "$Gateway$path" -Headers $h -ContentType "application/json" -Body ($body | ConvertTo-Json -Depth 5)
    return $r
}
function Login($u, $p) { (Post "/api/auth/login" @{ username = $u; password = $p }).token }
function Ensure($create) { try { & $create | Out-Null } catch { if ([int]$_.Exception.Response.StatusCode -ne 409) { throw } } }

$admin = Login "admin" $AdminPassword
Ensure { Post "/api/auth/users" @{ username = "faculty1"; email = "faculty1@exam.local"; password = "Faculty@123"; fullName = "Dr. Priya Sharma"; role = "FACULTY" } $admin }
$names = @{ student1 = "Rahul Verma"; student2 = "Ananya Reddy"; student3 = "Karthik Rao" }
foreach ($s in $names.Keys) {
    Ensure { Post "/api/auth/register" @{ username = $s; email = "$s@exam.local"; password = "Student@123"; fullName = $names[$s] } }
}
$fac = Login "faculty1" "Faculty@123"
Write-Host "Accounts ready: admin, faculty1, student1-3"

$existing = Invoke-RestMethod -Uri "$Gateway/api/questions?subject=$([uri]::EscapeDataString($subject))" -Headers @{ Authorization = "Bearer $fac" }
$ids = @()
if (@($existing).Count -ge 60) {
    $ids = @($existing | Where-Object type -eq "MCQ" | Sort-Object id | Select-Object -First 60 | ForEach-Object { $_.id })
    Write-Host "Question bank already loaded ($(@($existing).Count) questions)"
} else {
    $qs = Get-Content "$root\database\seed\java-questions.json" -Raw | ConvertFrom-Json
    foreach ($q in $qs) {
        $r = Post "/api/questions" @{ type = "MCQ"; subject = $subject; topic = $q.topic; difficulty = $q.difficulty; text = $q.text; marks = 1
            optionA = $q.a; optionB = $q.b; optionC = $q.c; optionD = $q.d; correctOption = $q.answer } $fac
        $ids += $r.id
    }
    Post "/api/questions" @{ type = "PROGRAMMING"; subject = $subject; topic = "Strings"; difficulty = "MEDIUM"; marks = 10
        text = "Write a method that returns the reverse of a string."; sampleInput = "hello"; sampleOutput = "olleh" } $fac | Out-Null
    Post "/api/questions" @{ type = "PROGRAMMING"; subject = $subject; topic = "Collections"; difficulty = "HARD"; marks = 10
        text = "Write a method that returns the frequency of each word in a sentence as a Map<String,Integer>."
        sampleInput = "to be or not to be"; sampleOutput = "{to=2, be=2, or=1, not=1}" } $fac | Out-Null
    Write-Host "Loaded $($ids.Count) MCQs and 2 programming questions"
}

$exam = Post "/api/exams" @{ title = "Java Final Examination"; subject = $subject; durationMinutes = 60
    description = "60 multiple-choice questions, 1 mark each. The exam is submitted automatically when the timer ends."
    questionIds = $ids } $fac
$fmt = "yyyy-MM-ddTHH:mm:ss"
Invoke-RestMethod -Method Put -Uri "$Gateway/api/exams/$($exam.exam.id)/schedule" -Headers @{ Authorization = "Bearer $fac" } `
    -ContentType "application/json" -Body (@{ startTime = (Get-Date).AddMinutes(-1).ToString($fmt); endTime = (Get-Date).AddHours(3).ToString($fmt) } | ConvertTo-Json) | Out-Null
Write-Host "Scheduled '$($exam.exam.title)' (id $($exam.exam.id)): $($exam.questions.Count) questions, $($exam.exam.totalMarks) marks, 60 minutes, open for 3 hours"
