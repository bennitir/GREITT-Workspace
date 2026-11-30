$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'GLOGGT\pg-restore-secure-17-20261119'
$secret = Join-Path $root 'restore-password.dpapi'
$psql = 'C:\Program Files\PostgreSQL\17\bin\psql.exe'
$db = 'gloggt_local_own_transfer_20261123'
$secure = ConvertTo-SecureString -String (Get-Content -LiteralPath $secret -Raw).Trim()
$credential = [System.Management.Automation.PSCredential]::new('restore_admin', $secure)
$previous = $env:PGPASSWORD
try {
    $env:PGPASSWORD = $credential.GetNetworkCredential().Password
    $sql = @'
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $guard$
DECLARE r text := 'gloggt_local_own_transfer_app_20261123';
BEGIN
 IF current_database() <> 'gloggt_local_own_transfer_20261123' OR current_user <> 'restore_admin'
 OR inet_server_addr() <> inet '127.0.0.1' OR inet_server_port() <> 55434 THEN
 RAISE EXCEPTION 'Wrong database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r AND NOT rolsuper AND NOT rolbypassrls)
 OR EXISTS (SELECT 1 FROM pg_class c WHERE c.oid IN ('public."FinancialSourceClassification"'::regclass,'public."AuditEvent"'::regclass) AND pg_has_role(r,c.relowner,'MEMBER')) THEN
 RAISE EXCEPTION 'Unsafe runtime role'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public."Company" WHERE id=1000000001 AND name='GLOGGT LOCAL GERVIFYRIRTAEKI' AND "taxIdentityType"='INDIVIDUAL' AND "personalBusinessUse"='PERSONAL_ONLY')
 OR NOT EXISTS (SELECT 1 FROM public."BankTransaction" t JOIN public."BankAccount" b ON b.id=t."bankAccountId" WHERE t.id=1821 AND b.id=1000000001 AND b."companyId"=1000000001 AND t.reference='A01-TEST-20261130' AND t.amount=-3949)
 OR NOT EXISTS (SELECT 1 FROM public."Account" WHERE id=229 AND "companyId"=1000000001 AND "entryRole"='EXPENSE' AND "isActive") THEN
 RAISE EXCEPTION 'Fixture mismatch'; END IF;
 IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='FinancialSourceClassification' AND policyname NOT LIKE 'glg_a01_%') THEN RAISE EXCEPTION 'Unexpected classification policies'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='AuditEvent' AND policyname='glg_local_audit_insert_limit' AND permissive='RESTRICTIVE' AND cmd='INSERT' AND roles=ARRAY[r::name]) THEN RAISE EXCEPTION 'Unexpected audit policy'; END IF;
END $guard$;
ALTER TABLE public."FinancialSourceClassification" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS glg_a01_read ON public."FinancialSourceClassification";
CREATE POLICY glg_a01_read ON public."FinancialSourceClassification" FOR SELECT TO gloggt_local_own_transfer_app_20261123 USING ("companyId"=1000000001);
DROP POLICY IF EXISTS glg_a01_scope ON public."FinancialSourceClassification";
CREATE POLICY glg_a01_scope ON public."FinancialSourceClassification" AS RESTRICTIVE FOR ALL TO gloggt_local_own_transfer_app_20261123 USING ("companyId"=1000000001) WITH CHECK ("companyId"=1000000001);
DROP POLICY IF EXISTS glg_a01_insert ON public."FinancialSourceClassification";
CREATE POLICY glg_a01_insert ON public."FinancialSourceClassification" FOR INSERT TO gloggt_local_own_transfer_app_20261123 WITH CHECK ("companyId"=1000000001 AND "sourceType"='BANK_TRANSACTION' AND "sourceKey"='1821' AND classification='PERSONAL' AND source='USER_CONFIRMED' AND "confirmedByUserId"=1000000001 AND metadata->>'bankAccountId'='1000000001' AND metadata->'householdExpense'->>'accountId'='229' AND metadata->'householdExpense'->>'version'='household-expense-v1');
DROP POLICY IF EXISTS glg_a01_update ON public."FinancialSourceClassification";
CREATE POLICY glg_a01_update ON public."FinancialSourceClassification" FOR UPDATE TO gloggt_local_own_transfer_app_20261123 USING ("companyId"=1000000001 AND "sourceType"='BANK_TRANSACTION' AND "sourceKey"='1821' AND classification='PERSONAL' AND metadata->'householdExpense'->>'version'='household-expense-v1') WITH CHECK ("companyId"=1000000001 AND "sourceType"='BANK_TRANSACTION' AND "sourceKey"='1821' AND classification='PERSONAL' AND source='USER_CONFIRMED' AND "confirmedByUserId"=1000000001 AND metadata->>'bankAccountId'='1000000001' AND metadata->'householdExpense'->>'accountId'='229' AND metadata->'householdExpense'->>'version'='household-expense-v1');
DROP POLICY IF EXISTS glg_a01_delete ON public."FinancialSourceClassification";
CREATE POLICY glg_a01_delete ON public."FinancialSourceClassification" FOR DELETE TO gloggt_local_own_transfer_app_20261123 USING ("companyId"=1000000001 AND "sourceType"='BANK_TRANSACTION' AND "sourceKey"='1821' AND classification='PERSONAL' AND metadata->'householdExpense'->>'version'='household-expense-v1');
GRANT INSERT, UPDATE, DELETE ON public."FinancialSourceClassification" TO gloggt_local_own_transfer_app_20261123;
DO $seq$
DECLARE s text;
BEGIN
 s := pg_get_serial_sequence('public."FinancialSourceClassification"','id');
 IF s IS NULL THEN RAISE EXCEPTION 'Missing classification sequence'; END IF;
 EXECUTE format('GRANT USAGE ON SEQUENCE %s TO gloggt_local_own_transfer_app_20261123',s);
END $seq$;
ALTER POLICY glg_local_audit_insert_limit ON public."AuditEvent" WITH CHECK (
 "companyId"=1000000001 AND "userId"=1000000001 AND (
 ("entityType"='FinancialReconciliation' AND action IN ('CONFIRM_BANK_TO_BANK_OWN_TRANSFER','VOID_BANK_TO_BANK_OWN_TRANSFER')) OR
 ("entityType"='BankTransaction' AND "entityId"=1821 AND "parentEntityType"='BankAccount' AND "parentEntityId"=1000000001 AND source='USER' AND action IN ('CONFIRM_HOUSEHOLD_EXPENSE','CORRECT_HOUSEHOLD_EXPENSE','CLEAR_HOUSEHOLD_EXPENSE','ATTACH_HOUSEHOLD_EXPENSE_RECEIPT'))));
SELECT policyname, cmd FROM pg_policies WHERE schemaname='public' AND tablename='FinancialSourceClassification' ORDER BY policyname;
COMMIT;
'@
    $sql | & $psql -X -w -P pager=off -h 127.0.0.1 -p 55434 -U restore_admin -d $db -v ON_ERROR_STOP=1
    if ($LASTEXITCODE -ne 0) { throw 'STOPP: A01 permissions failed.' }
    Write-Host 'STENST: A01 LOCAL PERMISSIONS READY' -ForegroundColor Green
} finally { $env:PGPASSWORD = $previous }
