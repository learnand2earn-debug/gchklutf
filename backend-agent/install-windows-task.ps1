# Registers a silent, hidden Windows Scheduled Task that runs the NiniAnimeNox
# Backend Auto-Sync Agent automatically every 24 hours (no console popup).
param(
  [string]$TaskName = "NiniAnimeNox-DailySyncAgent",
  [string]$RunAt = "04:00",
  [switch]$AutoRebuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$NodePath = (Get-Command node -ErrorAction Stop).Source
$AgentScript = Join-Path $RepoRoot "backend-agent\sync-agent.mjs"

$ArgList = "`"$AgentScript`" --repair-posters"
if ($AutoRebuild) {
  $ArgList += " --rebuild"
}

# Use PowerShell hidden wrapper so no terminal window pops up on screen
$PsArgs = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -Command `"Set-Location '$RepoRoot'; & '$NodePath' $ArgList`""

$Action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $PsArgs -WorkingDirectory $RepoRoot
$Trigger = New-ScheduledTaskTrigger -Daily -At $RunAt
$Settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask `
  -TaskName $TaskName `
  -Action $Action `
  -Trigger $Trigger `
  -Settings $Settings `
  -Description "Hidden 24-hour backend catalog sync, link verifier, and poster generator for NiniAnimeNox." `
  -Force | Out-Null

Write-Host "Installed hidden 24h Windows Task '$TaskName' (runs daily at $RunAt)." -ForegroundColor Green
Write-Host "Logs will be saved to: $RepoRoot\backend-agent\logs\" -ForegroundColor Cyan
