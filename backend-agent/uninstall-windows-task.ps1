param(
  [string]$TaskName = "NiniAnimeNox-DailySyncAgent"
)

if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Host "Removed Windows Task '$TaskName'." -ForegroundColor Yellow
} else {
  Write-Host "Task '$TaskName' is not installed." -ForegroundColor Gray
}
