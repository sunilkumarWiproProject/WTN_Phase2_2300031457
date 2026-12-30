# Rebuilds and restarts ONE service without touching the others.
#   Usage: .\scripts\restart-service.ps1 api-gateway
#          .\scripts\restart-service.ps1 exam-service -SkipBuild
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("eureka-server", "api-gateway", "auth-service", "question-service", "exam-service",
                 "assessment-service", "result-service", "notification-service")]
    [string]$Service,
    [switch]$SkipBuild
)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
. "$root\local-env.ps1"

$jarName = "$Service-1.0.0.jar"
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -like "*$jarName*" } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force
    Write-Host "Stopped $Service (pid $($_.ProcessId))"
}
Start-Sleep -Seconds 2

if (-not $SkipBuild) {
    mvn -q -o -pl $Service -am install
    if ($LASTEXITCODE -ne 0) { throw "Build of $Service failed" }
}

New-Item -ItemType Directory -Force "$root\logs" | Out-Null
$p = Start-Process java -ArgumentList "-jar", "`"$root\$Service\target\$jarName`"" -PassThru -WindowStyle Hidden `
    -RedirectStandardOutput "$root\logs\$Service.log" -RedirectStandardError "$root\logs\$Service.err.log"
Write-Host "Started $Service (pid $($p.Id)). It takes about a minute to start and register with Eureka."
