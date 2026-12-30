# Live check of faculty self-registration with administrator approval.
#   Usage: .\scripts\faculty-approval-check.ps1 [-Base http://localhost:5173] [-AdminPassword Admin@123]
# Uses curl.exe because Windows PowerShell 5.1 hides the body of error responses.
param([string]$Base = "http://localhost:5173", [string]$AdminPassword = "Admin@123")
$ErrorActionPreference = "Stop"
$script:fail = 0
function Check($name, [bool]$ok, $detail = "") {
    if ($ok) { Write-Host "  PASS  $name" -ForegroundColor Green } else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:fail++ }
}
function Call($method, $path, $body = $null, $token = $null) {
    $out = [IO.Path]::GetTempFileName()
    $a = @("-s", "-o", $out, "-w", "%{http_code}", "-X", $method, "$Base$path")
    if ($token) { $a += @("-H", "Authorization: Bearer $token") }
    if ($null -ne $body) {
        $bf = [IO.Path]::GetTempFileName()
        [IO.File]::WriteAllText($bf, ($body | ConvertTo-Json -Compress))
        $a += @("-H", "Content-Type: application/json", "--data-binary", "@$bf")
    }
    $code = [int](& curl.exe @a)
    $text = Get-Content $out -Raw
    $json = $null
    if ($text) { try { $json = $text | ConvertFrom-Json } catch { } }
    [pscustomobject]@{ status = $code; body = $json }
}

$run = Get-Date -Format "HHmmss"
$u = "prof$run"
Write-Host "== Faculty self-registration with admin approval ($u)" -ForegroundColor Cyan

$r = Call POST "/api/auth/register" @{ username = $u; email = "$u@college.edu"; password = "Faculty@123"; fullName = "Dr. Test $run"; role = "FACULTY" }
Check "faculty registers -> 201 PENDING" ($r.status -eq 201 -and $r.body.status -eq "PENDING") "got $($r.status) $($r.body.status)"
$id = $r.body.id

$r = Call POST "/api/auth/login" @{ username = $u; password = "Faculty@123" }
Check "login before approval -> 403 with message" ($r.status -eq 403 -and $r.body.message -match "awaiting administrator approval") "got $($r.status) $($r.body.message)"

$r = Call POST "/api/auth/login" @{ username = $u; password = "wrong-password" }
Check "wrong password on pending account -> 401 (status not revealed)" ($r.status -eq 401)

$r = Call POST "/api/auth/register" @{ username = "x$run"; email = "x$run@college.edu"; password = "Faculty@123"; fullName = "X"; role = "ADMIN" }
Check "self-register as ADMIN -> 400" ($r.status -eq 400)

$admin = (Call POST "/api/auth/login" @{ username = "admin"; password = $AdminPassword }).body.token
$student = (Call POST "/api/auth/login" @{ username = "student1"; password = "Student@123" }).body.token

$r = Call GET "/api/auth/users/pending" $null $admin
Check "admin sees the request in pending list" ($r.status -eq 200 -and @($r.body | ForEach-Object { $_ } | Where-Object { $_.username -eq $u }).Count -eq 1)

if ($student) {
    $r = Call PUT "/api/auth/users/$id/approve" $null $student
    Check "student cannot approve -> 403" ($r.status -eq 403)
}

Start-Sleep 2
$r = Call GET "/api/notifications/me" $null $admin
Check "admins notified via Kafka (APPROVAL_REQUIRED)" (@($r.body | ForEach-Object { $_ } | Where-Object { $_.type -eq "APPROVAL_REQUIRED" -and $_.message -match $u }).Count -ge 1)

$r = Call PUT "/api/auth/users/$id/approve" $null $admin
Check "admin approves -> ACTIVE, reviewedBy admin" ($r.status -eq 200 -and $r.body.status -eq "ACTIVE" -and $r.body.reviewedBy -eq "admin")

$r = Call PUT "/api/auth/users/$id/approve" $null $admin
Check "approving twice -> 409" ($r.status -eq 409)

$r = Call POST "/api/auth/login" @{ username = $u; password = "Faculty@123" }
Check "login after approval -> 200 FACULTY" ($r.status -eq 200 -and $r.body.role -eq "FACULTY")
$fac = $r.body.token

$r = Call GET "/api/questions" $null $fac
Check "approved faculty can open the question bank" ($r.status -eq 200)

Start-Sleep 2
$r = Call GET "/api/notifications/me" $null $fac
$types = @($r.body | ForEach-Object { $_.type })
Check "faculty notified (REGISTRATION_PENDING + ACCOUNT_APPROVED)" (($types -contains "REGISTRATION_PENDING") -and ($types -contains "ACCOUNT_APPROVED")) "got $($types -join ',')"

# rejection path
$v = "rej$run"
$rid = (Call POST "/api/auth/register" @{ username = $v; email = "$v@college.edu"; password = "Faculty@123"; fullName = "Rejected $run"; role = "FACULTY" }).body.id
$r = Call PUT "/api/auth/users/$rid/reject" $null $admin
Check "admin rejects -> REJECTED" ($r.status -eq 200 -and $r.body.status -eq "REJECTED")
$r = Call POST "/api/auth/login" @{ username = $v; password = "Faculty@123" }
Check "rejected faculty cannot log in -> 403" ($r.status -eq 403 -and $r.body.message -match "not approved")

Write-Host ""
if ($script:fail -eq 0) { Write-Host "ALL CHECKS PASSED" -ForegroundColor Green; exit 0 } else { Write-Host "$($script:fail) CHECK(S) FAILED" -ForegroundColor Red; exit 1 }
