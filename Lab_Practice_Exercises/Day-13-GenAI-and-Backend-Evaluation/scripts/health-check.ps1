# Checks that every component of the Student Management system is up.
$out = @()
foreach ($u in "http://localhost:8081/actuator/health",
               "http://localhost:8082/actuator/health",
               "http://localhost:8083/actuator/health",
               "http://localhost:8080/actuator/health") {
    try { $out += "$u -> " + (Invoke-RestMethod $u -TimeoutSec 5).status }
    catch { $out += "$u -> DOWN: $($_.Exception.Message)" }
}
try {
    $e = Invoke-RestMethod "http://localhost:8761/eureka/apps" -Headers @{ Accept = "application/json" } -TimeoutSec 5
    $out += "Eureka registered: " + (($e.applications.application | ForEach-Object { $_.name }) -join ", ")
} catch { $out += "Eureka DOWN: $($_.Exception.Message)" }
try {
    $c = New-Object Net.Sockets.TcpClient("localhost", 9092); $c.Close(); $out += "Kafka 9092 -> UP"
} catch { $out += "Kafka 9092 -> DOWN" }
$out | Set-Content (Join-Path $PSScriptRoot "health-result.txt")
$out
