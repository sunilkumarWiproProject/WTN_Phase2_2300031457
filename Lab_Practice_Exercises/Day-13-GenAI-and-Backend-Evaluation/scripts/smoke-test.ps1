# End-to-end smoke test through the API gateway.
param([string]$Gateway = "http://localhost:8090")
$ErrorActionPreference = "Continue"
$log = @()
function Call($method, $path, $body) {
    $args = @{ Method = $method; Uri = "$Gateway$path"; TimeoutSec = 20; ContentType = "application/json" }
    if ($body) { $args.Body = ($body | ConvertTo-Json) }
    try {
        $r = Invoke-WebRequest @args -UseBasicParsing
        return "$method $path -> $($r.StatusCode) $($r.Content)"
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        $msg = ""
        try { $msg = (New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd() } catch {}
        return "$method $path -> $code $msg"
    }
}
$stamp = Get-Date -Format "HHmmss"
$log += Call POST "/api/students" @{ firstName = "Asha"; lastName = "Rao"; email = "asha$stamp@example.com" }
$sid = ((Invoke-RestMethod "$Gateway/api/students") | Select-Object -Last 1).id
$log += Call POST "/api/courses" @{ code = "CS$stamp"; title = "Intro to CS"; credits = 4 }
$cid = ((Invoke-RestMethod "$Gateway/api/courses") | Select-Object -Last 1).id
$log += Call POST "/api/marks" @{ studentId = $sid; courseId = $cid; score = 85.5 }
$log += Call GET "/api/marks/student/$sid"
$log += Call POST "/api/students" @{ firstName = "Asha"; lastName = "Rao"; email = "asha$stamp@example.com" }   # expect 409
$log += Call POST "/api/students" @{ firstName = "X"; lastName = "Y"; email = "bad" }                         # expect 400
$log += Call POST "/api/marks" @{ studentId = 999999; courseId = $cid; score = 50 }                          # expect 404
$log += Call GET "/api/students/999999"                                                                       # expect 404
$log | Set-Content (Join-Path $PSScriptRoot "smoke-result.txt")
