# New loopback-only databases. Never drops or overwrites an existing database.
param([string]$BackupPath)
$ErrorActionPreference='Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$pgBin='C:\Program Files\PostgreSQL\17\bin'
$stamp=[DateTime]::UtcNow.ToString('yyyyMMddHHmmss')
$db="ai02_release_$stamp"
$dir=Join-Path $root ".scratch/ai02-release/rehearse-$stamp"
New-Item -ItemType Directory -Path $dir | Out-Null
$securePath=Join-Path $env:LOCALAPPDATA 'GLOGGT/pg-restore-secure-17-20261119/restore-password.dpapi'
$secure=ConvertTo-SecureString -String (Get-Content -LiteralPath $securePath -Raw).Trim()
$names=@('PGHOST','PGPORT','PGUSER','PGDATABASE','PGPASSWORD','PGSSLMODE','PGOPTIONS','PGSERVICE','PGSERVICEFILE','PGHOSTADDR')
$previous=@{}
foreach($name in $names) { $previous[$name]=[Environment]::GetEnvironmentVariable($name,'Process'); [Environment]::SetEnvironmentVariable($name,$null,'Process') }
function RunSql([string]$sql) {
  $file=Join-Path $dir 'command.sql'
  [IO.File]::WriteAllText($file,$sql,[Text.UTF8Encoding]::new($false))
  & "$pgBin/psql.exe" -X -w -v ON_ERROR_STOP=1 -f $file
  if($LASTEXITCODE -ne 0) { throw 'Local SQL failed' }
}
try {
  $env:PGHOST='127.0.0.1'; $env:PGPORT='55434'; $env:PGUSER='restore_admin'; $env:PGDATABASE=$db
  $env:PGPASSWORD=([PSCredential]::new('restore_admin',$secure)).GetNetworkCredential().Password
  $env:PGSSLMODE='disable'
  & "$pgBin/createdb.exe" -w $db
  if($LASTEXITCODE -ne 0) { throw 'Could not create NEW local rehearsal database' }
  if($BackupPath) {
    $backup=(Resolve-Path -LiteralPath $BackupPath).Path
    $toc = Join-Path $dir 'restore-toc.txt'
    & "$pgBin/pg_restore.exe" --list --file=$toc $backup
    if($LASTEXITCODE -ne 0) { throw 'TOC read failed' }

    $lines = [IO.File]::ReadAllLines($toc)
    $pattern = '^\s*\d+;\s+\d+\s+\d+\s+SCHEMA\s+(?:-\s+)?public(?:\s|$)'
    $matchesFound = @($lines | Where-Object { $_ -match $pattern })

    if($matchesFound.Count -ne 1) {
        throw 'Expected exactly one public schema entry. STOP.'
    }

    $filtered = @($lines | ForEach-Object {
        if($_ -match $pattern) { ';' + $_ } else { $_ }
    })

    [IO.File]::WriteAllLines($toc,$filtered,[Text.UTF8Encoding]::new($false))
    Write-Output 'PUBLIC SCHEMA FILTER: PASS'

    & "$pgBin/pg_restore.exe" -w --exit-on-error --single-transaction --no-owner --no-acl --use-list=$toc --dbname=$db $backup
    if($LASTEXITCODE -ne 0) { throw 'Restore failed; stop. No migration attempted' }
    # Record counts only; never export customer row contents.
    RunSql 'SELECT count(*) AS companies FROM public."CompanyBookkeepingSettings"; SELECT count(*) AS receipts FROM public."Receipt"; SELECT count(*) AS migrations FROM public._prisma_migrations;'
  } else {
    RunSql @'
CREATE TABLE public."CompanyBookkeepingSettings" (id integer PRIMARY KEY);
CREATE TABLE public."Receipt" (id integer PRIMARY KEY);
INSERT INTO public."CompanyBookkeepingSettings" VALUES (1);
INSERT INTO public."Receipt" VALUES (1);
CREATE TABLE public._prisma_migrations (
 id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL, finished_at timestamptz,
 migration_name varchar(255) NOT NULL, logs text, rolled_back_at timestamptz,
 started_at timestamptz NOT NULL DEFAULT now(), applied_steps_count integer NOT NULL DEFAULT 0);
'@
  }
  $apply=Join-Path $root '.scratch/ai02-release/apply-ai02.sql'
  $text=[IO.File]::ReadAllText($apply)
  # Force a failure after DDL but before history/COMMIT, then prove atomic rollback.
  $fault=Join-Path $dir 'fault.sql'
  [IO.File]::WriteAllText($fault,$text.Replace('INSERT INTO public._prisma_migrations','SELECT 1/0; INSERT INTO public._prisma_migrations'),[Text.UTF8Encoding]::new($false))
  & "$pgBin/psql.exe" -X -w -v ON_ERROR_STOP=1 -f $fault
  if($LASTEXITCODE -eq 0) { throw 'Expected failure did not occur' }
  RunSql @'
DO $$ BEGIN
 IF to_regtype('public."ReceiptAiMode"') IS NOT NULL OR EXISTS
 (SELECT 1 FROM public._prisma_migrations WHERE migration_name='20261210082532_receipt_ai_controls')
 THEN RAISE EXCEPTION 'Rollback failed'; END IF;
END $$;
'@
  & "$pgBin/psql.exe" -X -w -v ON_ERROR_STOP=1 -f $apply
  if($LASTEXITCODE -ne 0) { throw 'Migration rehearsal failed' }
  & "$pgBin/psql.exe" -X -w -v ON_ERROR_STOP=1 -f $apply
  if($LASTEXITCODE -eq 0) { throw 'Repeat migration was not rejected' }
  RunSql 'SELECT count(*) AS migration_rows FROM public._prisma_migrations WHERE migration_name=''20261210082532_receipt_ai_controls'';'
  @{result='PASS';database=$db;restore=[bool]$BackupPath;failureRollback=$true;repeatRejected=$true;finishedAt=[DateTime]::UtcNow.ToString('o')} | ConvertTo-Json | Set-Content -Encoding utf8 (Join-Path $dir 'result.json')
  Write-Output "PASS; isolated database retained: $db; evidence: $dir"
} finally {
  foreach($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
}
