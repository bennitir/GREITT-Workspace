& {
    $ErrorActionPreference = 'Stop'
    Set-Location -LiteralPath 'C:\GLÖGGT'
    $report = Join-Path $PSScriptRoot 'GLOGGT-AFHENDING-2026-12-02.md'
    if (!(Test-Path -LiteralPath $report)) { throw 'Place both downloaded files in the same folder.' }
    if ((git branch --show-current) -ne 'main') { throw 'STOPP: Not main.' }
    if (git diff --cached --name-only) { throw 'STOPP: Existing staged changes.' }
    $root = Join-Path $env:LOCALAPPDATA 'GLOGGT\pg-restore-secure-17-20261119'
    $backup = Join-Path $env:LOCALAPPDATA ('GLOGGT\backups\handoff-20261202-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    New-Item -ItemType Directory -Path $backup | Out-Null
    $pg = 'C:\Program Files\PostgreSQL\17\bin'
    $data = Join-Path $root 'data'
    & "$pg\pg_ctl.exe" -D $data status
    if ($LASTEXITCODE -ne 0) {
        & "$pg\pg_ctl.exe" -D $data -l (Join-Path $root 'postgres-start.log') -o '-p 55434 -h 127.0.0.1' -w start
        if ($LASTEXITCODE -ne 0) { throw 'STOPP: Local PostgreSQL start failed.' }
    }
    $secure = ConvertTo-SecureString -String (Get-Content -LiteralPath (Join-Path $root 'restore-password.dpapi') -Raw).Trim()
    $credential = [PSCredential]::new('restore_admin', $secure)
    $previous = $env:PGPASSWORD
    try {
        $env:PGPASSWORD = $credential.GetNetworkCredential().Password
        $connection = @('-h','127.0.0.1','-p','55434','-U','restore_admin','-d','gloggt_local_own_transfer_20261123','-w')
        $guard = @'
DO $$ BEGIN
IF current_database() <> 'gloggt_local_own_transfer_20261123' OR current_user <> 'restore_admin' OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet OR inet_server_port() IS DISTINCT FROM 55434 THEN RAISE EXCEPTION 'Wrong database'; END IF;
IF NOT EXISTS (SELECT 1 FROM public."CompanyDataRequestSettings" WHERE "companyId"=1000000001) THEN RAISE EXCEPTION 'Missing fixture settings'; END IF;
IF NOT EXISTS (SELECT 1 FROM public."CompanyMessage" WHERE "companyId"=1000000001 AND "taskId" IS NOT NULL AND "requestKind"='MANUAL') THEN RAISE EXCEPTION 'Missing fixture message'; END IF;
END $$;
'@
        $guard | & "$pg\psql.exe" -X @connection -v ON_ERROR_STOP=1
        if ($LASTEXITCODE -ne 0) { throw 'STOPP: Local database verification failed.' }
        $dump = Join-Path $backup 'local-gloggt.dump'
        & "$pg\pg_dump.exe" @connection -Fc -f $dump
        if ($LASTEXITCODE -ne 0) { throw 'STOPP: Local dump failed.' }
        & "$pg\pg_restore.exe" --list $dump | Set-Content -LiteralPath (Join-Path $backup 'dump-contents.txt') -Encoding UTF8
        if ($LASTEXITCODE -ne 0) { throw 'STOPP: Dump list failed.' }
    } finally { $env:PGPASSWORD = $previous }
    $destination = 'docs/GLOGGT-AFHENDING-2026-12-02.md'
    if (Test-Path -LiteralPath $destination) {
        if ((Get-FileHash -LiteralPath $report).Hash -ne (Get-FileHash -LiteralPath $destination).Hash) { throw 'STOPP: Different existing report.' }
    } else { Copy-Item -LiteralPath $report -Destination $destination }
    $log = (Resolve-Path -LiteralPath 'docs/GLÖGGT-VINNULOG.md').Path
    $entry = @'
### 02.12.2026 - G01.3-G01.5 - Staðbundin raunprófun

- Gagnalistar og viðtakandi vistaðir og staðfestir í viðmóti.
- VSK-innköllun send innan GLÖGGT kl. 20:36; móttaka og verkefnatengd saga staðfest.
- Enginn ytri tölvupóstur úr local. Production áfram ae607cd í TEST-ham samkvæmt síðustu staðfestingu.
- Sjálfvirkar áminningar, fullnaðarvörn tvísendinga og afhending ólokin.
- Nákvæm afhending: docs/GLOGGT-AFHENDING-2026-12-02.md.
'@
    $original = [IO.File]::ReadAllText($log)
    if (!$original.Contains('### 02.12.2026 - G01.3-G01.5 -')) {
        [IO.File]::WriteAllText($log, $original.TrimEnd()+"`n`n"+$entry.Trim()+"`n", [Text.UTF8Encoding]::new($false))
    }
    $paths = @('app/fyrirtaeki/[id]/page.tsx','app/verkefni/[id]/page.tsx','app/actions/messageActions.ts','app/actions/dataRequestSettingsActions.ts','components/CompanyDataRequestSettings.tsx','prisma/schema.prisma','prisma/migrations/20261202140000_company_data_request_settings/migration.sql','prisma/migrations/20261202175500_task_message_history/migration.sql','docs/GLÖGGT-VINNULOG.md',$destination)
    foreach ($path in $paths) { if (!(Test-Path -LiteralPath $path)) { throw "STOPP: Missing $path" } }
    git --literal-pathspecs add -- @paths
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: git add failed.' }
    git diff --cached --check
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: git diff check failed.' }
    git diff --cached --stat
    git commit -m 'wip(g01): preserve verified local data requests and task message history'
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: commit failed.' }
    $bundle = Join-Path $backup 'GLOGGT-ALL-HISTORY.bundle'
    git bundle create $bundle --all
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: bundle failed.' }
    git bundle verify $bundle
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: bundle verify failed.' }
    git status -sb
    $remaining = @(git status --porcelain)
    if ($remaining.Count -ne 0) { throw 'STOPP: Other changes remain; inspect git status before shutdown.' }
    git log -1 --oneline
    Get-FileHash -LiteralPath $dump,$bundle,$destination -Algorithm SHA256 | Format-List
    Write-Host "Backup: $backup"
    Write-Host 'STENST: G01 LOCAL HANDOFF - NO PUSH' -ForegroundColor Green
}
