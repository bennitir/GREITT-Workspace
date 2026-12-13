// Emits the single reviewed SQL transaction; does not connect to any database.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const name = '20261210082532_receipt_ai_controls';
const source = fs.readFileSync(path.join(root, 'prisma/migrations', name, 'migration.sql'));
const checksum = crypto.createHash('sha256').update(source).digest('hex');
const known = '36b153632a19663b2b5d8e481a817afe3653984817fca62e685d6906f9aed5e1';
if (checksum !== known) throw Error('Reviewed migration bytes changed; stop and review.');
const sql = `\\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
SET LOCAL search_path = public, pg_catalog;
LOCK TABLE public."CompanyBookkeepingSettings", public."Receipt", public._prisma_migrations IN ACCESS EXCLUSIVE MODE;
DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public._prisma_migrations WHERE migration_name = '${name}') THEN
    RAISE EXCEPTION 'AI02_HISTORY_ALREADY_PRESENT: inspect; do not rerun';
  END IF;
  IF EXISTS (SELECT 1 FROM public._prisma_migrations WHERE finished_at IS NULL AND rolled_back_at IS NULL) THEN
    RAISE EXCEPTION 'UNFINISHED_MIGRATION';
  END IF;
  IF to_regtype('public."ReceiptAiMode"') IS NOT NULL OR EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND
    ((table_name='CompanyBookkeepingSettings' AND column_name IN ('receiptAiMode','receiptAiPolicyVersion'))
      OR (table_name='Receipt' AND column_name='readingDiagnostic'))
  ) THEN RAISE EXCEPTION 'AI02_PARTIAL_OR_EXISTING_SCHEMA'; END IF;
END $guard$;
${source.toString('utf8')}
DO $verify$
BEGIN
  IF (SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) FROM pg_enum e
      WHERE e.enumtypid='public."ReceiptAiMode"'::regtype) <> ARRAY['OFF','ASK','AUTO'] THEN
    RAISE EXCEPTION 'ENUM_MISMATCH';
  END IF;
  IF EXISTS (SELECT 1 FROM public."CompanyBookkeepingSettings" WHERE "receiptAiMode" <> 'OFF' OR "receiptAiPolicyVersion" <> 0)
    OR EXISTS (SELECT 1 FROM public."Receipt" WHERE "readingDiagnostic" IS NOT NULL) THEN
    RAISE EXCEPTION 'UNEXPECTED_INITIAL_VALUES';
  END IF;
END $verify$;
INSERT INTO public._prisma_migrations
 (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
 VALUES ('${crypto.randomUUID()}', '${checksum}', now(), '${name}', NULL, NULL, now(), 1);
COMMIT;
SELECT migration_name,checksum,finished_at FROM public._prisma_migrations WHERE migration_name='${name}';
SELECT table_name,column_name,data_type,udt_name,is_nullable,column_default FROM information_schema.columns
WHERE table_schema='public' AND ((table_name='CompanyBookkeepingSettings' AND column_name IN ('receiptAiMode','receiptAiPolicyVersion'))
 OR (table_name='Receipt' AND column_name='readingDiagnostic'));
`;
const dir = path.join(root, '.scratch/ai02-release');
fs.mkdirSync(dir, {recursive:true});
fs.writeFileSync(path.join(dir, 'apply-ai02.sql'), sql);
console.log('Prepared .scratch/ai02-release/apply-ai02.sql; no database connection.');
