# Live check of the change-password feature with a temporary student account.
#   Usage: .\scripts\password-change-check.ps1 [-Base http://localhost:5173]
# Prints the temporary username at the end so it can be removed afterwards.
param([string]$Base = "http://localhost:5173")
$ErrorActionPreference = "Stop"
$script:fail = 0
function Check($name, [bool]$ok, $detail = "") {
    if ($ok) { Write-Host "  PASS  $name" -ForegroundColor Green } else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:fail++ }
}
$jar = [IO.Path]::GetTempFileName()
function Call($method, $path, $body = $null, [switch]$Session) {
    $out = [IO.Path]::GetTempFileName()
    $a = @("-s", "-o", $out, "-w", "%{http_code}", "-X", $method, "$Base$path")
    if ($Session) { $a += @("-b", $jar, "-c", $jar) }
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

$u = "pwcheck$(Get-Date -Format HHmmss)"
Write-Host "== Change password ($u)" -ForegroundColor Cyan
$r = Call POST "/api/auth/register" @{ username = $u; email = "$u@college.edu"; password = "Initial123"; fullName = "Password Check" }
Check "temporary student registered" ($r.status -eq 201) "got $($r.status)"
$r = Call POST "/api/auth/login" @{ username = $u; password = "Initial123" } -Session
Check "login (normal account, no forced change)" ($r.status -eq 200 -and -not $r.body.mustChangePassword)
$r = Call PUT "/api/auth/me/password" @{ currentPassword = "WRONG"; newPassword = "Changed456" } -Session
Check "wrong current password -> 400 (session kept)" ($r.status -eq 400 -and $r.body.message -eq "Current password is incorrect") "got $($r.status) $($r.body.message)"
$r = Call PUT "/api/auth/me/password" @{ currentPassword = "Initial123"; newPassword = "weak" } -Session
Check "weak new password -> 400 with field error" ($r.status -eq 400 -and $r.body.errors.newPassword)
$r = Call PUT "/api/auth/me/password" @{ currentPassword = "Initial123"; newPassword = "Initial123" } -Session
Check "same password -> 400" ($r.status -eq 400)
$r = Call PUT "/api/auth/me/password" @{ currentPassword = "Initial123"; newPassword = "Changed456" } -Session
Check "password changed -> 200" ($r.status -eq 200) "got $($r.status)"
$r = Call GET "/api/auth/me" -Session
Check "still signed in (cookie replaced)" ($r.status -eq 200 -and $r.body.passwordChangedAt)
$r = Call POST "/api/auth/login" @{ username = $u; password = "Initial123" }
Check "old password rejected -> 401" ($r.status -eq 401)
$r = Call POST "/api/auth/login" @{ username = $u; password = "Changed456" }
Check "new password works -> 200" ($r.status -eq 200)
$r = Call PUT "/api/auth/me/password" @{ currentPassword = "a"; newPassword = "Abcdefg123" }
Check "change without signing in -> 401" ($r.status -eq 401)

Write-Host ""
Write-Host "Temporary account: $u"
if ($script:fail -eq 0) { Write-Host "ALL CHECKS PASSED" -ForegroundColor Green; exit 0 } else { Write-Host "$($script:fail) CHECK(S) FAILED" -ForegroundColor Red; exit 1 }
