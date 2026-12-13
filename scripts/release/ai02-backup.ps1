# Run only in the approved maintenance window, after ingress is closed and drained.
# Public-schema rollback backup, not a full Supabase/Storage disaster-recovery image.
param(
  [Parameter(Mandatory=$true)][string]$SessionPoolerHost,
  [Parameter(Mandatory=$true)][string]$OutputDirectory,
  [Parameter(Mandatory=$true)][string]$CaFile,
  [Parameter(Mandatory=$true)][SecureString]$Password
)
$ErrorActionPreference = 'Stop'
if ($SessionPoolerHost -notmatch '^aws-[0-9]+-eu-central-1\.pooler\.supabase\.com$') { throw 'Unexpected Production session pooler host' }
if (!(Test-Path -LiteralPath $CaFile -PathType Leaf)) { throw 'Trusted CA file missing' }
$pgBin = 'C:\Program Files\PostgreSQL\17\bin'
$stamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmssZ')
$folder = Join-Path ([IO.Path]::GetFullPath($OutputDirectory)) "AI02-$stamp"
if (Test-Path -LiteralPath $folder) { throw 'Backup directory already exists' }
New-Item -ItemType Directory -Path $folder | Out-Null
$names = @('PGHOST','PGPORT','PGUSER','PGDATABASE','PGPASSWORD','PGSSLMODE','PGSSLROOTCERT','PGOPTIONS','PGSERVICE','PGSERVICEFILE','PGHOSTADDR')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process'); [Environment]::SetEnvironmentVariable($name,$null,'Process') }
try {
  $env:PGHOST=$SessionPoolerHost; $env:PGPORT='5432'; $env:PGUSER='postgres.wjobcdjhqjirgyfbeuze'; $env:PGDATABASE='postgres'
  $env:PGPASSWORD=([PSCredential]::new('postgres',$Password)).GetNetworkCredential().Password
  $env:PGSSLMODE='verify-full'; $env:PGSSLROOTCERT=[IO.Path]::GetFullPath($CaFile)
  $env:PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=600000'
  $dump = Join-Path $folder 'public.dump'
  & "$pgBin\pg_dump.exe" -w --format=custom --schema=public --lock-wait-timeout=10000 --file=$dump
  if ($LASTEXITCODE -ne 0) { throw 'Backup failed; partial output must not be used' }
  & "$pgBin\pg_restore.exe" --list $dump | Set-Content -Encoding utf8 (Join-Path $folder 'toc.txt')
  if ($LASTEXITCODE -ne 0) { throw 'Backup archive cannot be read' }
  Get-FileHash -LiteralPath $dump -Algorithm SHA256 | Select-Object Hash | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $folder 'sha256.json')
  Write-Output "Backup created: $folder. Restore rehearsal REQUIRED before migration."
} finally {
  foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
  $Password = $null
}
