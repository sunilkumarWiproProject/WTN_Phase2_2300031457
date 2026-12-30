# Starts Kafka (Docker) and every Spring Boot service as background processes.
# Logs go to .\logs\<service>.log. Stop everything with .\stop-all.ps1
#   Usage:  .\start-all.ps1            (build first, then start)
#           .\start-all.ps1 -SkipBuild
param([switch]$SkipBuild)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
Set-Location $root

if (-not (Test-Path "$root\local-env.ps1")) {
    Write-Error "local-env.ps1 not found. Copy local-env.example.ps1 to local-env.ps1 and set your MySQL password."
}
. "$root\local-env.ps1"

$dockerBin = "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin"
if (Test-Path $dockerBin) { $env:Path = "$dockerBin;$env:Path" }

Write-Host "Starting Kafka..." -ForegroundColor Cyan
docker compose up -d

if (-not $SkipBuild) {
    Write-Host "Building backend..." -ForegroundColor Cyan
    mvn -q -DskipTests install
    if ($LASTEXITCODE -ne 0) { throw "Maven build failed" }
}

New-Item -ItemType Directory -Force "$root\logs" | Out-Null

function Start-Service-Jar($name, $waitSeconds) {
    $jar = "$root\$name\target\$name-1.0.0.jar"
    Write-Host "Starting $name" -ForegroundColor Green
    $p = Start-Process java -ArgumentList "-jar", "`"$jar`"" -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput "$root\logs\$name.log" -RedirectStandardError "$root\logs\$name.err.log"
    Add-Content "$root\logs\pids.txt" $p.Id
    Start-Sleep -Seconds $waitSeconds
}

Remove-Item "$root\logs\pids.txt" -ErrorAction SilentlyContinue
Start-Service-Jar "eureka-server" 15
foreach ($s in "auth-service", "question-service", "exam-service", "assessment-service", "result-service", "notification-service") {
    Start-Service-Jar $s 3
}
Start-Service-Jar "api-gateway" 0

Write-Host ""
Write-Host "Waiting for all 7 services to register with Eureka (usually 2-3 minutes)..." -ForegroundColor Cyan
$expected = 7
$deadline = (Get-Date).AddMinutes(6)
$up = 0
while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 10
    try {
        $apps = (Invoke-RestMethod "http://localhost:8761/eureka/apps" -Headers @{ Accept = "application/json" } -TimeoutSec 5).applications.application
        $up = @(@($apps) | Where-Object { @($_.instance)[0].status -eq "UP" }).Count
    } catch { $up = 0 }
    Write-Host "  $up / $expected services up"
    if ($up -ge $expected) { break }
}
Write-Host ""
if ($up -ge $expected) {
    Write-Host "READY. Start the website: in the frontend folder run 'npm run dev', then open http://localhost:5173" -ForegroundColor Green
    Write-Host "       Swagger UI: http://localhost:9000/swagger-ui.html" -ForegroundColor Green
} else {
    Write-Host "Not all services came up within 6 minutes. Check the logs in $root\logs" -ForegroundColor Yellow
}
Write-Host "  Eureka dashboard : http://localhost:8761"
Write-Host "  API gateway      : http://localhost:9000"
Write-Host "  Kafka UI         : http://localhost:8090"
Write-Host "  Logs             : $root\logs"
