# SchoolOS Logical Postgres Backup Script (Windows)
# Usage: .\scripts\backup-db.ps1
$ErrorActionPreference = "Stop"

$DbUrl = $env:SUPABASE_DB_URL
if ([string]::IsNullOrWhiteSpace($DbUrl)) {
  $DbUrl = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
}

$BackupDir = Join-Path $PSScriptRoot "..\backups"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$OutFile = Join-Path $BackupDir "schoolos_public_$Timestamp.sql"

Write-Host "Creating logical backup of public schema -> $OutFile"
if (Get-Command pg_dump -ErrorAction SilentlyContinue) {
  pg_dump "$DbUrl" --schema=public --no-owner --no-privileges --file="$OutFile"
} else {
  docker exec supabase_db_schoolos pg_dump -U postgres --schema=public --no-owner --no-privileges postgres | Out-File -Encoding utf8 "$OutFile"
}

Write-Host "Backup complete: $OutFile"
