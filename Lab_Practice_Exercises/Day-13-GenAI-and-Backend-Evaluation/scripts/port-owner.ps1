param([int]$Port = 8080)
$out = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
    $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($_.OwningProcess)"
    "Port $Port PID $($_.OwningProcess): $($p.Name) $($p.CommandLine)"
}
if (-not $out) { $out = "Port $Port is free" }
$out | Set-Content (Join-Path $PSScriptRoot "port-result.txt")
