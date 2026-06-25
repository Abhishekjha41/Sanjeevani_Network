# Stops Sanjeevani Network services running on :4000, :5001, :5173.
foreach ($port in 4000, 5001, 5173) {
  try {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop |
      Select-Object -ExpandProperty OwningProcess -Unique |
      ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue; Write-Host "Stopped PID $_ on :$port" }
  } catch { Write-Host "Nothing listening on :$port" }
}
