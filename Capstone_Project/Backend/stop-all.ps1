# Stops the Spring Boot services of this project (only java processes running this project's jars).
# Kafka keeps running; use "docker compose down" to stop it.
$services = "eureka-server", "api-gateway", "auth-service", "question-service", "exam-service",
            "assessment-service", "result-service", "notification-service"
$pattern = "(" + (($services | ForEach-Object { [regex]::Escape("$_-1.0.0.jar") }) -join "|") + ")"

$stopped = 0
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -match $pattern } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    Write-Host "Stopped $($Matches[1]) (pid $($_.ProcessId))"
    $stopped++
}
Remove-Item "$PSScriptRoot\logs\pids.txt" -ErrorAction SilentlyContinue
if ($stopped -eq 0) { Write-Host "No services were running." }
