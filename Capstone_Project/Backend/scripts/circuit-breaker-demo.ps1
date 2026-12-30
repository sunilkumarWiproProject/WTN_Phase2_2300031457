# Demonstrates Resilience4j: behaviour of the system when question-service is unavailable.
#   1. Stops question-service.
#   2. Calls "create exam" (exam-service -> question-service) repeatedly: fallback returns 503 quickly,
#      and after 5 failures the circuit opens (calls are rejected without even trying the network).
#   3. Shows that the rest of the system (login, exam list, results) keeps working.
#   4. Restarts question-service and shows the circuit closing again.
# Run from the project root while the system is running (start-all.ps1).
param([string]$Gateway = "http://localhost:9000", [string]$AdminPassword = "Admin@123")
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

# Uses curl.exe because Windows PowerShell 5.1 does not expose the body of chunked error responses.
function Call($method, $path, $token, $body = $null) {
    $tmp = [IO.Path]::GetTempFileName()
    $curlArgs = @("-s", "-o", $tmp, "-w", "%{http_code}", "-X", $method, "$Gateway$path", "-H", "Authorization: Bearer $token")
    if ($body) {
        $bodyFile = [IO.Path]::GetTempFileName()
        [IO.File]::WriteAllText($bodyFile, ($body | ConvertTo-Json -Compress))
        $curlArgs += @("-H", "Content-Type: application/json", "--data-binary", "@$bodyFile")
    }
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $code = [int](& curl.exe @curlArgs)
    $ms = $sw.ElapsedMilliseconds
    $msg = ""
    if ($code -ge 400) { try { $msg = (Get-Content $tmp -Raw | ConvertFrom-Json).message } catch { } }
    Remove-Item $tmp -ErrorAction SilentlyContinue
    [pscustomobject]@{ status = $code; ms = $ms; message = $msg }
}

function CircuitState {
    $cb = Invoke-RestMethod "http://localhost:8083/actuator/circuitbreakers"
    $names = $cb.circuitBreakers.PSObject.Properties.Name | Where-Object { $_ -like "QuestionClient*" }
    ($names | ForEach-Object { "$_ = $($cb.circuitBreakers.$_.state)" }) -join "; "
}

$token = (Invoke-RestMethod "$Gateway/api/auth/login" -Method Post -ContentType "application/json" `
    -Body (@{ username = "admin"; password = $AdminPassword } | ConvertTo-Json)).token
# Creates a 1-question draft exam picked at random from the whole bank (needs at least one question).
$exam = @{ title = "Circuit breaker demo"; subject = "Demo"; durationMinutes = 10; random = @{ count = 1 } }

Write-Host "== Baseline (question-service up)" -ForegroundColor Cyan
$r = Call POST "/api/exams" $token $exam
Write-Host "  create exam -> $($r.status) in $($r.ms) ms  $($r.message)"

Write-Host "== Stopping question-service" -ForegroundColor Cyan
$line = netstat -ano | Select-String ":8082\s.*LISTENING" | Select-Object -First 1
if ($line) { Stop-Process -Id ([int]($line.Line.Trim() -split "\s+")[-1]) -Force; Start-Sleep 2 }

Write-Host "== Calls while question-service is down" -ForegroundColor Cyan
for ($i = 1; $i -le 8; $i++) {
    $r = Call POST "/api/exams" $token $exam
    Write-Host ("  call {0}: {1} in {2,5} ms  {3}" -f $i, $r.status, $r.ms, $r.message)
}
Write-Host "  circuit: $(CircuitState)" -ForegroundColor Yellow

Write-Host "== Other features still work" -ForegroundColor Cyan
Write-Host "  list exams    -> $((Call GET '/api/exams' $token).status)"
Write-Host "  list users    -> $((Call GET '/api/auth/users' $token).status)"
Write-Host "  notifications -> $((Call GET '/api/notifications/me' $token).status)"

Write-Host "== Restarting question-service" -ForegroundColor Cyan
if (Test-Path "$root\local-env.ps1") { . "$root\local-env.ps1" }
$p = Start-Process java -ArgumentList "-jar", "`"$root\question-service\target\question-service-1.0.0.jar`"" -PassThru -WindowStyle Hidden `
    -RedirectStandardOutput "$root\logs\question-service.log" -RedirectStandardError "$root\logs\question-service.err.log"
Add-Content "$root\logs\pids.txt" $p.Id
Write-Host "  waiting for it to start and register with Eureka..."
$ok = $false
for ($i = 0; $i -lt 60 -and -not $ok; $i++) {
    Start-Sleep 5
    $r = Call POST "/api/exams" $token $exam
    $ok = $r.status -ne 503
}
Write-Host "  create exam -> $($r.status) in $($r.ms) ms  $($r.message)"
Write-Host "  circuit: $(CircuitState)" -ForegroundColor Green
