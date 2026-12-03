param([switch]$Inspect)
$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '..\..'))
$g01Root = Join-Path $env:LOCALAPPDATA 'GLOGGT\pg-restore-secure-17-20261119'
$g01Secure = ConvertTo-SecureString -String (Get-Content -LiteralPath (Join-Path $g01Root 'restore-password.dpapi') -Raw).Trim()
$g01Credential = [PSCredential]::new('restore_admin', $g01Secure)
$g01Previous = $env:PGPASSWORD
try {
  $env:PGPASSWORD = $g01Credential.GetNetworkCredential().Password
  if ($Inspect) {
    @'
SELECT current_database(), current_user, inet_server_port();
SELECT tablename, policyname, roles, cmd, qual, with_check FROM pg_policies WHERE tablename IN ('CompanyMessage','CompanyTask','CompanyDataRequestSettings','Company','User','UserCompany');
SELECT "id", "status", "dataRequestStatus" FROM "CompanyTask" WHERE "companyId"=1000000001;
SELECT "recipientUserId" FROM "CompanyDataRequestSettings" WHERE "companyId"=1000000001;
SELECT "userId", "isActive", "emailNotificationsEnabled", "canManageCompanySettings" FROM "UserCompany" WHERE "companyId"=1000000001;
'@ | & 'C:\Program Files\PostgreSQL\17\bin\psql.exe' -X -w -h 127.0.0.1 -p 55434 -U restore_admin -d gloggt_local_own_transfer_20261123 -v ON_ERROR_STOP=1 -P pager=off
  } else {
    & node --require tsx/cjs scripts/message-concurrency.postgres.cjs
  }
  if ($LASTEXITCODE -ne 0) { throw "G01 local check failed: $LASTEXITCODE" }
} finally { $env:PGPASSWORD = $g01Previous }
