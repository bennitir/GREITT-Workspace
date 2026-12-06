# Local-only UI integration. Never loads a production environment file.
$ErrorActionPreference = 'Stop'
$testDb = 'gloggt_table_receipts_20261205'
$pgBin = 'C:\Program Files\PostgreSQL\17\bin'
$secretPath = 'C:\Users\benni\AppData\Local\GLOGGT\pg-restore-secure-17-20261119\restore-password.dpapi'
$secure = ConvertTo-SecureString -String (Get-Content -LiteralPath $secretPath -Raw).Trim()
$credential = [System.Management.Automation.PSCredential]::new('restore_admin', $secure)
$oldPassword = $env:PGPASSWORD
$oldDatabase = $env:DATABASE_URL
try {
  $env:PGPASSWORD = $credential.GetNetworkCredential().Password
  $existing = & "$pgBin\psql.exe" -X -w -h 127.0.0.1 -p 55434 -U restore_admin -d postgres -Atc "SELECT datname FROM pg_database WHERE datname='gloggt_table_receipts_20261205'"
  if ($LASTEXITCODE -ne 0) { throw 'Local database connection failed.' }
  if (-not $existing) {
    & "$pgBin\createdb.exe" -h 127.0.0.1 -p 55434 -U restore_admin $testDb
    if ($LASTEXITCODE -ne 0) { throw 'Local test database creation failed.' }
  }
  $encoded = [Uri]::EscapeDataString($env:PGPASSWORD)
  $env:DATABASE_URL = "postgresql://restore_admin:${encoded}@127.0.0.1:55434/$testDb"
  & node node_modules/prisma/build/index.js db push --schema prisma/schema.prisma
  if ($LASTEXITCODE -ne 0) { throw 'Local schema setup failed.' }
  & node --import tsx scripts/local-testing/table-receipts.browser.cjs
  if ($LASTEXITCODE -ne 0) { throw 'Local UI verification failed.' }
} finally {
  $env:PGPASSWORD = $oldPassword
  $env:DATABASE_URL = $oldDatabase
}
