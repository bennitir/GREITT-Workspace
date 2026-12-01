-- A03 local-only installation of rollback-tested definitions. No production installation.
BEGIN ISOLATION LEVEL SERIALIZABLE;
DO $guard$
BEGIN
 IF current_database()<>'gloggt_local_own_transfer_20261123' OR current_user<>'restore_admin' OR inet_server_addr()::text NOT IN ('127.0.0.1','127.0.0.1/32') OR inet_server_port()<>55434 THEN RAISE EXCEPTION 'A03_WRONG_DATABASE'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public."Company" WHERE id=1000000001 AND name='GLOGGT LOCAL GERVIFYRIRTAEKI') OR NOT EXISTS (SELECT 1 FROM public."BankAccount" WHERE id=1000000001 AND "companyId"=1000000001) THEN RAISE EXCEPTION 'A03_WRONG_FIXTURE'; END IF;
 IF NOT public.gloggt_bank_claim_guard_ready_v1() THEN RAISE EXCEPTION 'A03_EXISTING_GUARD_NOT_READY'; END IF;
 IF EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" WHERE "bankTransactionId" IS NOT NULL) THEN RAISE EXCEPTION 'A03_UNEXPECTED_BANK_HISTORY'; END IF;
END $guard$;
DO $check$ BEGIN
 IF regexp_replace(pg_get_functiondef('public.gloggt_bank_claim_guard_ready_v1()'::regprocedure),'[[:space:]]','','g') <> regexp_replace($expected$CREATE OR REPLACE FUNCTION public.gloggt_bank_claim_guard_ready_v1()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE required_count integer;
BEGIN
  IF to_regclass('public."BankAllocationClaim"') IS NULL OR
     to_regclass('public."BankAllocationClaimHistory"') IS NULL OR
     to_regprocedure('public.gloggt_claim_release_if_unused_v2(integer,integer)') IS NULL OR
     to_regclass('public."FamilyTransferSplit"') IS NOT NULL THEN RETURN false; END IF;

    IF to_regclass('public."FamilyLoanLedgerMovement"') IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_constraint c
        WHERE c.conrelid =
          'public."FamilyLoanLedgerMovement"'::regclass
        AND c.conname = 'a02_local_no_bank_link'
        AND c.contype = 'c'
        AND c.convalidated
        AND regexp_replace(
          pg_get_expr(c.conbin,c.conrelid),
          '[[:space:]()]','','g'
        ) = '"bankTransactionId"ISNULL'
      ) THEN RETURN false; END IF;

      IF EXISTS (
        SELECT 1 FROM public."FamilyLoanLedgerMovement"
        WHERE "bankTransactionId" IS NOT NULL
      ) THEN RETURN false; END IF;
    END IF;

  IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class
      WHERE oid='public."BankAllocationClaim"'::regclass AND relrowsecurity) OR
     NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class
      WHERE oid='public."BankAllocationClaimHistory"'::regclass AND relrowsecurity)
      THEN RETURN false; END IF;
  IF NOT EXISTS(
    SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a
      ON a.attrelid=i.indrelid AND a.attnum=i.indkey[0]
    WHERE i.indrelid='public."BankAllocationClaim"'::regclass
      AND i.indisunique AND i.indisvalid AND i.indisready
      AND i.indnkeyatts=1 AND i.indpred IS NULL AND a.attname='bankTransactionId'
  ) THEN RETURN false; END IF;
  SELECT count(*) INTO required_count
    FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
    WHERE t.tgname IN (
      'gloggt_claim_payment_v1','gloggt_claim_participant_v1',
      'gloggt_claim_parent_v1','gloggt_claim_bank_source_v1',
      'gloggt_claim_bank_account_v1','gloggt_claim_event_company_v3',
      'gloggt_claim_row_guard_v2',
      'gloggt_claim_audit_v2','gloggt_claim_history_immutable_v2'
    ) AND c.relnamespace='public'::regnamespace
      AND t.tgenabled IN ('O','A') AND NOT t.tgisinternal
      AND (t.tgtype::integer & 1)=1
      AND (c.relname,t.tgname,t.tgfoid) IN (
        ('FinancialEventPayment','gloggt_claim_payment_v1',
          to_regprocedure('public.gloggt_claim_payment_guard_v1()')),
        ('FinancialReconciliationParticipant','gloggt_claim_participant_v1',
          to_regprocedure('public.gloggt_claim_participant_guard_v1()')),
        ('FinancialReconciliation','gloggt_claim_parent_v1',
          to_regprocedure('public.gloggt_claim_parent_guard_v1()')),
        ('BankTransaction','gloggt_claim_bank_source_v1',
          to_regprocedure('public.gloggt_claim_bank_guard_v1()')),
        ('BankAccount','gloggt_claim_bank_account_v1',
          to_regprocedure('public.gloggt_claim_account_guard_v1()')),
        ('FinancialEvent','gloggt_claim_event_company_v3',
          to_regprocedure('public.gloggt_claim_event_company_guard_v3()')),
        ('BankAllocationClaim','gloggt_claim_row_guard_v2',
          to_regprocedure('public.gloggt_claim_row_guard_v2()')),
        ('BankAllocationClaim','gloggt_claim_audit_v2',
          to_regprocedure('public.gloggt_claim_audit_v2()')),
        ('BankAllocationClaimHistory','gloggt_claim_history_immutable_v2',
          to_regprocedure('public.gloggt_claim_history_immutable_v2()'))
      );
  IF required_count<>9 THEN RETURN false; END IF;
  -- Persistent ACL-drift gate: the installer checks permissions once,
  -- but the app verifier must keep rejecting confirmations if privileges drift.
  -- to_regprocedure returns NULL for missing functions: fail closed.
  IF (SELECT count(DISTINCT to_regprocedure(w.name))
      FROM (VALUES
         ('public.gloggt_claim_take_line_v1(integer,integer,text,text,text)'),
         ('public.gloggt_claim_release_if_unused_v2(integer,integer)'),
         ('public.gloggt_claim_payment_guard_v1()'),
         ('public.gloggt_claim_participant_guard_v1()'),
         ('public.gloggt_claim_parent_guard_v1()'),
         ('public.gloggt_claim_bank_guard_v1()'),
         ('public.gloggt_claim_account_guard_v1()'),
         ('public.gloggt_claim_event_company_guard_v3()'),
         ('public.gloggt_claim_row_guard_v2()'),
         ('public.gloggt_claim_audit_v2()'),
         ('public.gloggt_claim_history_immutable_v2()'),
         ('public.gloggt_bank_claim_guard_ready_v1()')
      ) AS w(name)) <> 12 THEN RETURN false; END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_roles r
    CROSS JOIN (VALUES
         ('public.gloggt_claim_take_line_v1(integer,integer,text,text,text)'),
         ('public.gloggt_claim_release_if_unused_v2(integer,integer)'),
         ('public.gloggt_claim_payment_guard_v1()'),
         ('public.gloggt_claim_participant_guard_v1()'),
         ('public.gloggt_claim_parent_guard_v1()'),
         ('public.gloggt_claim_bank_guard_v1()'),
         ('public.gloggt_claim_account_guard_v1()'),
         ('public.gloggt_claim_event_company_guard_v3()'),
         ('public.gloggt_claim_row_guard_v2()'),
         ('public.gloggt_claim_audit_v2()'),
         ('public.gloggt_claim_history_immutable_v2()'),
         ('public.gloggt_bank_claim_guard_ready_v1()')
    ) AS w(name)
    WHERE r.rolname IN ('anon','authenticated','service_role')
      AND pg_catalog.has_function_privilege(r.oid,to_regprocedure(w.name),'EXECUTE')
  ) THEN RETURN false; END IF;
  -- RLS by itself is not enough; deny inherited and direct SQL privileges.
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles r
    WHERE r.rolname IN ('anon','authenticated','service_role')
      AND (
        pg_catalog.has_table_privilege(r.oid,'public."BankAllocationClaim"',
          'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR
        pg_catalog.has_table_privilege(r.oid,'public."BankAllocationClaimHistory"',
          'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR
        pg_catalog.has_sequence_privilege(r.oid,'public."BankAllocationClaim_id_seq"',
          'USAGE,SELECT,UPDATE') OR
        pg_catalog.has_sequence_privilege(r.oid,'public."BankAllocationClaimHistory_id_seq"',
          'USAGE,SELECT,UPDATE')
      )
  ) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."BankAllocationClaim" c
    JOIN public."BankTransaction" b ON b.id=c."bankTransactionId"
    JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
    WHERE c."companyId"<>ba."companyId") THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialEventPayment" p
    JOIN public."BankTransaction" b ON b.id=p."bankTransactionId"
    WHERE p.status='CONFIRMED' GROUP BY p."bankTransactionId"
    HAVING sum(p.amount)>max(abs(b.amount)) OR min(p.amount)<=0) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialEventPayment" p
    JOIN public."FinancialEvent" e ON e.id=p."eventId"
    JOIN public."BankTransaction" b ON b.id=p."bankTransactionId"
    JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
    LEFT JOIN public."BankAllocationClaim" c ON c."bankTransactionId"=b.id
    WHERE p.status='CONFIRMED' AND
      (e."companyId"<>ba."companyId" OR c."companyId" IS DISTINCT FROM ba."companyId" OR
       c.kind IS DISTINCT FROM 'ORDINARY' OR c."ownerFamily" IS DISTINCT FROM 'EVENT_PAYMENT_LEDGER' OR
       c."ownerKey" IS DISTINCT FROM b.id::text)) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialReconciliationParticipant" p
    JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
    LEFT JOIN public."BankAllocationClaim" c ON
      c."bankTransactionId"=(CASE WHEN p."sourceKey"~'^[1-9][0-9]{0,9}$'
                                  THEN CASE WHEN p."sourceKey"::numeric<=2147483647
                                            THEN p."sourceKey"::integer ELSE NULL END
                                  ELSE NULL END)
    WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION' AND
      (c."companyId" IS DISTINCT FROM r."companyId" OR
       c.kind IS DISTINCT FROM 'ORDINARY' OR
       c."ownerFamily" IS DISTINCT FROM
          (CASE WHEN r."reconciliationType"='BANK_TO_FINANCIAL_EVENT'
                THEN 'EVENT_PAYMENT_LEDGER' ELSE 'RECONCILIATION' END) OR
       c."ownerKey" IS DISTINCT FROM
          (CASE WHEN r."reconciliationType"='BANK_TO_FINANCIAL_EVENT'
                THEN p."sourceKey" ELSE r.id::text END))) THEN RETURN false; END IF;
  -- No released claim may have any confirmed bank owner. An active claim
  -- must have at least one confirmed owner. This also detects missing release.
  IF EXISTS (
    SELECT 1 FROM public."BankAllocationClaim" c
    WHERE (c."state"='RELEASED' AND (
        EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
          WHERE p."bankTransactionId"=c."bankTransactionId" AND p.status='CONFIRMED') OR
        EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
          JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
          WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION'
            AND p."sourceKey"=c."bankTransactionId"::text)
      )) OR (c."state"='ACTIVE' AND NOT (
        EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
          WHERE p."bankTransactionId"=c."bankTransactionId" AND p.status='CONFIRMED') OR
        EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
          JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
          WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION'
            AND p."sourceKey"=c."bankTransactionId"::text)
      ))
  ) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public."BankAllocationClaim" c WHERE NOT EXISTS (
    SELECT 1 FROM public."BankAllocationClaimHistory" h
    WHERE h."bankTransactionId"=c."bankTransactionId"
      AND h."id"=(SELECT max(h2."id") FROM public."BankAllocationClaimHistory" h2
                    WHERE h2."bankTransactionId"=c."bankTransactionId")
      AND h."toState"=c."state" AND h."ownerFamily"=c."ownerFamily"
      AND h."ownerKey"=c."ownerKey"
  )) THEN RETURN false; END IF;
  RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END
$function$$expected$,'[[:space:]]','','g') THEN RAISE EXCEPTION 'A03_SOURCE_CHANGED: gloggt_bank_claim_guard_ready_v1()'; END IF;
END $check$;
DO $check$ BEGIN
 IF regexp_replace(pg_get_functiondef('public.gloggt_claim_release_if_unused_v2(integer,integer)'::regprocedure),'[[:space:]]','','g') <> regexp_replace($expected$CREATE OR REPLACE FUNCTION public.gloggt_claim_release_if_unused_v2(p_bank_id integer, p_company_id integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE actual_company integer; active_claim record;
BEGIN
  SELECT ba."companyId" INTO actual_company FROM public."BankTransaction" b
  JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
  WHERE b.id=p_bank_id FOR UPDATE OF b;
  IF NOT FOUND OR actual_company IS DISTINCT FROM p_company_id THEN
    RAISE EXCEPTION 'CLAIM_V2_RELEASE_BANK_SCOPE_MISMATCH';
  END IF;
  SELECT "state","companyId" INTO active_claim
    FROM public."BankAllocationClaim" WHERE "bankTransactionId"=p_bank_id FOR UPDATE;
  IF NOT FOUND OR active_claim."companyId" IS DISTINCT FROM p_company_id OR
     active_claim."state"='RELEASED' THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
      WHERE p."bankTransactionId"=p_bank_id AND p.status='CONFIRMED') OR
     EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
       JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
       WHERE p."sourceType"='BANK_TRANSACTION' AND p."sourceKey"=p_bank_id::text
         AND r.status='CONFIRMED') THEN
    RETURN;
  END IF;
  UPDATE public."BankAllocationClaim" SET
    "state"='RELEASED',"releasedAt"=clock_timestamp()
  WHERE "bankTransactionId"=p_bank_id AND "state"='ACTIVE';
END
$function$$expected$,'[[:space:]]','','g') THEN RAISE EXCEPTION 'A03_SOURCE_CHANGED: gloggt_claim_release_if_unused_v2(integer,integer)'; END IF;
END $check$;
DO $check$ BEGIN
 IF regexp_replace(pg_get_functiondef('public.v03_family_loan_movement_guard()'::regprocedure),'[[:space:]]','','g') <> regexp_replace($expected$CREATE OR REPLACE FUNCTION public.v03_family_loan_movement_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE original record; parent_id integer; child_id integer; current_balance numeric; bank_amount numeric; delta numeric;
BEGIN
  IF public.v03_family_actor(NEW."companyId") IS DISTINCT FROM NEW."createdByUserId"
    THEN RAISE EXCEPTION 'FAMILY_LOAN_UNAUTHORIZED'; END IF;
  -- Every writer serializes on the same account, including direct SQL users.
  SELECT "parentPersonId","childPersonId" INTO parent_id,child_id
  FROM public."FamilyLoanLedgerAccount" WHERE id=NEW."loanId" AND "companyId"=NEW."companyId" FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'FAMILY_LOAN_MISSING_OR_WRONG_COMPANY'; END IF;
  IF NEW.kind='REVERSAL' THEN
    SELECT * INTO original FROM public."FamilyLoanLedgerMovement"
      WHERE id=NEW."reversalOfId" AND "loanId"=NEW."loanId" AND "companyId"=NEW."companyId" FOR SHARE;
    IF NOT FOUND OR original.kind='REVERSAL' OR original."amountIsk"<>NEW."amountIsk"
       OR original."effectiveDate">NEW."effectiveDate"
       OR EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" WHERE "reversalOfId"=NEW."reversalOfId")
      THEN RAISE EXCEPTION 'FAMILY_LOAN_REVERSAL_INVALID'; END IF;
  END IF;
  IF NEW."bankTransactionId" IS NOT NULL THEN
    RAISE EXCEPTION 'A02_BANK_LINKS_NOT_ENABLED';
  END IF;
  -- Independent database protection against repayments beyond the loan's
  -- actual recorded balance. Existing reverse effects are included.
  SELECT COALESCE(sum(CASE WHEN m.kind IN ('OPENING_BALANCE','ADVANCE') THEN m."amountIsk"
       WHEN m.kind='REPAYMENT' THEN -m."amountIsk"
       WHEN o.kind='REPAYMENT' THEN m."amountIsk"
       ELSE -m."amountIsk" END),0)
  INTO current_balance FROM public."FamilyLoanLedgerMovement" m
  LEFT JOIN public."FamilyLoanLedgerMovement" o ON o.id=m."reversalOfId"
  WHERE m."loanId"=NEW."loanId";
  -- Determine the signed effect using PL/pgSQL control flow.  A CASE
  -- expression directly inside this IF caused the original parse failure.
  IF NEW.kind IN ('OPENING_BALANCE','ADVANCE') THEN
    delta := NEW."amountIsk";
  ELSIF NEW.kind='REPAYMENT' THEN
    delta := -NEW."amountIsk";
  ELSIF NEW.kind='REVERSAL' THEN
    IF original.kind='REPAYMENT' THEN
      delta := NEW."amountIsk";
    ELSE
      delta := -NEW."amountIsk";
    END IF;
  ELSE
    RAISE EXCEPTION 'FAMILY_LOAN_KIND_INVALID';
  END IF;
  IF current_balance + delta < 0 THEN
    RAISE EXCEPTION 'FAMILY_LOAN_NEGATIVE_BALANCE';
  END IF;
  RETURN NEW;
END $function$$expected$,'[[:space:]]','','g') THEN RAISE EXCEPTION 'A03_SOURCE_CHANGED: v03_family_loan_movement_guard()'; END IF;
END $check$;
ALTER TABLE public."FamilyLoanLedgerMovement" DROP CONSTRAINT a02_local_no_bank_link;
ALTER TABLE public."FamilyLoanLedgerMovement" DROP CONSTRAINT family_loan_movement_bank_unique;
CREATE INDEX a03_family_bank_history ON public."FamilyLoanLedgerMovement"("bankTransactionId") WHERE "bankTransactionId" IS NOT NULL;
CREATE OR REPLACE FUNCTION public.v03_family_loan_movement_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE original record; parent_id integer; child_id integer; current_balance numeric; bank_amount numeric; delta numeric;
BEGIN
  IF public.v03_family_actor(NEW."companyId") IS DISTINCT FROM NEW."createdByUserId"
    THEN RAISE EXCEPTION 'FAMILY_LOAN_UNAUTHORIZED'; END IF;
  -- Every writer serializes on the same account, including direct SQL users.
  SELECT "parentPersonId","childPersonId" INTO parent_id,child_id
  FROM public."FamilyLoanLedgerAccount" WHERE id=NEW."loanId" AND "companyId"=NEW."companyId" FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'FAMILY_LOAN_MISSING_OR_WRONG_COMPANY'; END IF;
  IF NEW.kind='REVERSAL' THEN
    SELECT * INTO original FROM public."FamilyLoanLedgerMovement"
      WHERE id=NEW."reversalOfId" AND "loanId"=NEW."loanId" AND "companyId"=NEW."companyId" FOR SHARE;
    IF NOT FOUND OR original.kind='REVERSAL' OR original."amountIsk"<>NEW."amountIsk"
       OR original."effectiveDate">NEW."effectiveDate"
       OR EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" WHERE "reversalOfId"=NEW."reversalOfId")
      THEN RAISE EXCEPTION 'FAMILY_LOAN_REVERSAL_INVALID'; END IF;
  END IF;
  IF NEW."bankTransactionId" IS NOT NULL THEN
    IF current_setting('transaction_isolation') <> 'serializable' OR NEW.kind <> 'REPAYMENT' OR NEW."companyId" <> 1000000001 THEN
      RAISE EXCEPTION 'A03_FULL_REPAYMENT_ONLY'; END IF;
    SELECT b.amount INTO bank_amount FROM public."BankTransaction" b JOIN public."BankAccount" a ON a.id=b."bankAccountId"
      WHERE b.id=NEW."bankTransactionId" AND a."companyId"=NEW."companyId" AND a.id=1000000001
        AND a."isActive" AND b.status='UNRECONCILED' AND b.date::date=NEW."effectiveDate"
        AND b.reference='A03-TEST-20261201' FOR UPDATE OF b FOR SHARE OF a;
    IF NOT FOUND OR bank_amount IS DISTINCT FROM NEW."amountIsk"::numeric THEN RAISE EXCEPTION 'A03_BANK_AMOUNT_OR_SCOPE'; END IF;
    IF EXISTS (SELECT 1 FROM public."FinancialSourceClassification" f WHERE f."companyId"=NEW."companyId" AND f."sourceType"='BANK_TRANSACTION' AND f."sourceKey"=NEW."bankTransactionId"::text AND (f.classification NOT IN ('PERSONAL','REVIEW') OR f.metadata::jsonb ? 'householdExpense'))
      OR EXISTS (SELECT 1 FROM public."FinancialEventPayment" p WHERE p."bankTransactionId"=NEW."bankTransactionId" AND p.status NOT IN ('VOID','REJECTED'))
      OR EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId" WHERE p."sourceType"='BANK_TRANSACTION' AND p."sourceKey"=NEW."bankTransactionId"::text AND r.status NOT IN ('VOID','REJECTED'))
      OR EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m WHERE m."bankTransactionId"=NEW."bankTransactionId" AND NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id))
      THEN RAISE EXCEPTION 'A03_BANK_ALREADY_ALLOCATED'; END IF;
    PERFORM public.gloggt_claim_take_line_v1(NEW."bankTransactionId",NEW."companyId",'FAMILY','FAMILY_LEDGER',NEW."bankTransactionId"::text);
  ELSIF NEW.kind='REVERSAL' THEN
    IF original."bankTransactionId" IS NOT NULL THEN
      IF current_setting('transaction_isolation') <> 'serializable' OR NEW."effectiveDate" <> original."effectiveDate" THEN RAISE EXCEPTION 'A03_REVERSAL_DATE_OR_ISOLATION'; END IF;
      PERFORM 1 FROM public."BankTransaction" b WHERE b.id=original."bankTransactionId" FOR UPDATE;
      IF NOT EXISTS (SELECT 1 FROM public."BankAllocationClaim" c WHERE c."bankTransactionId"=original."bankTransactionId" AND c."companyId"=NEW."companyId" AND c.kind='FAMILY' AND c."ownerFamily"='FAMILY_LEDGER' AND c."ownerKey"=original."bankTransactionId"::text AND c.state='ACTIVE') THEN RAISE EXCEPTION 'A03_REVERSAL_CLAIM_MISSING'; END IF;
    END IF;
  END IF;
  -- Independent database protection against repayments beyond the loan's
  -- actual recorded balance. Existing reverse effects are included.
  SELECT COALESCE(sum(CASE WHEN m.kind IN ('OPENING_BALANCE','ADVANCE') THEN m."amountIsk"
       WHEN m.kind='REPAYMENT' THEN -m."amountIsk"
       WHEN o.kind='REPAYMENT' THEN m."amountIsk"
       ELSE -m."amountIsk" END),0)
  INTO current_balance FROM public."FamilyLoanLedgerMovement" m
  LEFT JOIN public."FamilyLoanLedgerMovement" o ON o.id=m."reversalOfId"
  WHERE m."loanId"=NEW."loanId";
  -- Determine the signed effect using PL/pgSQL control flow.  A CASE
  -- expression directly inside this IF caused the original parse failure.
  IF NEW.kind IN ('OPENING_BALANCE','ADVANCE') THEN
    delta := NEW."amountIsk";
  ELSIF NEW.kind='REPAYMENT' THEN
    delta := -NEW."amountIsk";
  ELSIF NEW.kind='REVERSAL' THEN
    IF original.kind='REPAYMENT' THEN
      delta := NEW."amountIsk";
    ELSE
      delta := -NEW."amountIsk";
    END IF;
  ELSE
    RAISE EXCEPTION 'FAMILY_LOAN_KIND_INVALID';
  END IF;
  IF current_balance + delta < 0 THEN
    RAISE EXCEPTION 'FAMILY_LOAN_NEGATIVE_BALANCE';
  END IF;
  RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION public.gloggt_claim_release_if_unused_v2(p_bank_id integer, p_company_id integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE actual_company integer; active_claim record;
BEGIN
  SELECT ba."companyId" INTO actual_company FROM public."BankTransaction" b
  JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
  WHERE b.id=p_bank_id FOR UPDATE OF b;
  IF NOT FOUND OR actual_company IS DISTINCT FROM p_company_id THEN
    RAISE EXCEPTION 'CLAIM_V2_RELEASE_BANK_SCOPE_MISMATCH';
  END IF;
  SELECT "state","companyId" INTO active_claim
    FROM public."BankAllocationClaim" WHERE "bankTransactionId"=p_bank_id FOR UPDATE;
  IF NOT FOUND OR active_claim."companyId" IS DISTINCT FROM p_company_id OR
     active_claim."state"='RELEASED' THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m
      WHERE m."bankTransactionId"=p_bank_id AND NOT EXISTS
      (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id)) OR
      EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
      WHERE p."bankTransactionId"=p_bank_id AND p.status='CONFIRMED') OR
     EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
       JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
       WHERE p."sourceType"='BANK_TRANSACTION' AND p."sourceKey"=p_bank_id::text
         AND r.status='CONFIRMED') THEN
    RETURN;
  END IF;
  UPDATE public."BankAllocationClaim" SET
    "state"='RELEASED',"releasedAt"=clock_timestamp()
  WHERE "bankTransactionId"=p_bank_id AND "state"='ACTIVE';
END
$function$;
CREATE FUNCTION public.a03_family_bank_release() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE bank_id integer;
BEGIN
 IF NEW.kind='REVERSAL' THEN
   SELECT "bankTransactionId" INTO bank_id FROM public."FamilyLoanLedgerMovement" WHERE id=NEW."reversalOfId" AND "companyId"=NEW."companyId";
   IF bank_id IS NOT NULL THEN
     PERFORM public.gloggt_claim_release_if_unused_v2(bank_id,NEW."companyId");
     IF NOT EXISTS (SELECT 1 FROM public."BankAllocationClaim" WHERE "bankTransactionId"=bank_id AND state='RELEASED') THEN RAISE EXCEPTION 'A03_RELEASE_FAILED'; END IF;
   END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.a03_family_bank_release() FROM PUBLIC;
CREATE TRIGGER a03_family_bank_release AFTER INSERT ON public."FamilyLoanLedgerMovement" FOR EACH ROW EXECUTE FUNCTION public.a03_family_bank_release();
CREATE OR REPLACE FUNCTION public.gloggt_bank_claim_guard_ready_v1()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE required_count integer;
BEGIN
  IF to_regclass('public."BankAllocationClaim"') IS NULL OR
     to_regclass('public."BankAllocationClaimHistory"') IS NULL OR
     to_regprocedure('public.gloggt_claim_release_if_unused_v2(integer,integer)') IS NULL OR
     to_regclass('public."FamilyTransferSplit"') IS NOT NULL THEN RETURN false; END IF;

    IF to_regclass('public."FamilyLoanLedgerMovement"') IS NULL THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgrelid='public."FamilyLoanLedgerMovement"'::regclass AND t.tgname='a03_family_bank_release' AND t.tgenabled IN ('O','A') AND t.tgfoid=to_regprocedure('public.a03_family_bank_release()') AND t.tgtype=5 AND NOT t.tgisinternal) THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgrelid='public."FamilyLoanLedgerMovement"'::regclass AND t.tgname='family_loan_movement_guard' AND t.tgenabled IN ('O','A') AND t.tgfoid=to_regprocedure('public.v03_family_loan_movement_guard()') AND t.tgtype=7 AND NOT t.tgisinternal) THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid='public."FamilyLoanLedgerMovement"'::regclass AND relrowsecurity AND relforcerowsecurity) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m
      LEFT JOIN public."FamilyLoanLedgerMovement" z ON z."reversalOfId"=m.id
      LEFT JOIN public."BankAllocationClaim" c ON c."bankTransactionId"=m."bankTransactionId"
      LEFT JOIN public."BankTransaction" b ON b.id=m."bankTransactionId"
      LEFT JOIN public."BankAccount" a ON a.id=b."bankAccountId"
      WHERE m."bankTransactionId" IS NOT NULL AND z.id IS NULL AND
      (c."companyId" IS DISTINCT FROM m."companyId" OR c.kind IS DISTINCT FROM 'FAMILY'
       OR c."ownerFamily" IS DISTINCT FROM 'FAMILY_LEDGER' OR c."ownerKey" IS DISTINCT FROM m."bankTransactionId"::text
       OR c.state IS DISTINCT FROM 'ACTIVE' OR a."companyId" IS DISTINCT FROM m."companyId"
       OR m.kind <> 'REPAYMENT' OR b.amount IS DISTINCT FROM m."amountIsk"::numeric
       OR b.date::date IS DISTINCT FROM m."effectiveDate")) THEN RETURN false; END IF;
  IF EXISTS (SELECT m."bankTransactionId" FROM public."FamilyLoanLedgerMovement" m
      WHERE m."bankTransactionId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id)
      GROUP BY m."bankTransactionId" HAVING count(*)>1) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public."BankAllocationClaim" c WHERE c.state='ACTIVE' AND c."ownerFamily"='FAMILY_LEDGER' AND NOT (EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m
          WHERE m."bankTransactionId"=c."bankTransactionId"
            AND NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id)))) THEN RETURN false; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class
      WHERE oid='public."BankAllocationClaim"'::regclass AND relrowsecurity) OR
     NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class
      WHERE oid='public."BankAllocationClaimHistory"'::regclass AND relrowsecurity)
      THEN RETURN false; END IF;
  IF NOT EXISTS(
    SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a
      ON a.attrelid=i.indrelid AND a.attnum=i.indkey[0]
    WHERE i.indrelid='public."BankAllocationClaim"'::regclass
      AND i.indisunique AND i.indisvalid AND i.indisready
      AND i.indnkeyatts=1 AND i.indpred IS NULL AND a.attname='bankTransactionId'
  ) THEN RETURN false; END IF;
  SELECT count(*) INTO required_count
    FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
    WHERE t.tgname IN (
      'gloggt_claim_payment_v1','gloggt_claim_participant_v1',
      'gloggt_claim_parent_v1','gloggt_claim_bank_source_v1',
      'gloggt_claim_bank_account_v1','gloggt_claim_event_company_v3',
      'gloggt_claim_row_guard_v2',
      'gloggt_claim_audit_v2','gloggt_claim_history_immutable_v2'
    ) AND c.relnamespace='public'::regnamespace
      AND t.tgenabled IN ('O','A') AND NOT t.tgisinternal
      AND (t.tgtype::integer & 1)=1
      AND (c.relname,t.tgname,t.tgfoid) IN (
        ('FinancialEventPayment','gloggt_claim_payment_v1',
          to_regprocedure('public.gloggt_claim_payment_guard_v1()')),
        ('FinancialReconciliationParticipant','gloggt_claim_participant_v1',
          to_regprocedure('public.gloggt_claim_participant_guard_v1()')),
        ('FinancialReconciliation','gloggt_claim_parent_v1',
          to_regprocedure('public.gloggt_claim_parent_guard_v1()')),
        ('BankTransaction','gloggt_claim_bank_source_v1',
          to_regprocedure('public.gloggt_claim_bank_guard_v1()')),
        ('BankAccount','gloggt_claim_bank_account_v1',
          to_regprocedure('public.gloggt_claim_account_guard_v1()')),
        ('FinancialEvent','gloggt_claim_event_company_v3',
          to_regprocedure('public.gloggt_claim_event_company_guard_v3()')),
        ('BankAllocationClaim','gloggt_claim_row_guard_v2',
          to_regprocedure('public.gloggt_claim_row_guard_v2()')),
        ('BankAllocationClaim','gloggt_claim_audit_v2',
          to_regprocedure('public.gloggt_claim_audit_v2()')),
        ('BankAllocationClaimHistory','gloggt_claim_history_immutable_v2',
          to_regprocedure('public.gloggt_claim_history_immutable_v2()'))
      );
  IF required_count<>9 THEN RETURN false; END IF;
  -- Persistent ACL-drift gate: the installer checks permissions once,
  -- but the app verifier must keep rejecting confirmations if privileges drift.
  -- to_regprocedure returns NULL for missing functions: fail closed.
  IF (SELECT count(DISTINCT to_regprocedure(w.name))
      FROM (VALUES
         ('public.gloggt_claim_take_line_v1(integer,integer,text,text,text)'),
         ('public.gloggt_claim_release_if_unused_v2(integer,integer)'),
         ('public.gloggt_claim_payment_guard_v1()'),
         ('public.gloggt_claim_participant_guard_v1()'),
         ('public.gloggt_claim_parent_guard_v1()'),
         ('public.gloggt_claim_bank_guard_v1()'),
         ('public.gloggt_claim_account_guard_v1()'),
         ('public.gloggt_claim_event_company_guard_v3()'),
         ('public.gloggt_claim_row_guard_v2()'),
         ('public.gloggt_claim_audit_v2()'),
         ('public.gloggt_claim_history_immutable_v2()'),
         ('public.gloggt_bank_claim_guard_ready_v1()')
      ) AS w(name)) <> 12 THEN RETURN false; END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_roles r
    CROSS JOIN (VALUES
         ('public.gloggt_claim_take_line_v1(integer,integer,text,text,text)'),
         ('public.gloggt_claim_release_if_unused_v2(integer,integer)'),
         ('public.gloggt_claim_payment_guard_v1()'),
         ('public.gloggt_claim_participant_guard_v1()'),
         ('public.gloggt_claim_parent_guard_v1()'),
         ('public.gloggt_claim_bank_guard_v1()'),
         ('public.gloggt_claim_account_guard_v1()'),
         ('public.gloggt_claim_event_company_guard_v3()'),
         ('public.gloggt_claim_row_guard_v2()'),
         ('public.gloggt_claim_audit_v2()'),
         ('public.gloggt_claim_history_immutable_v2()'),
         ('public.gloggt_bank_claim_guard_ready_v1()')
    ) AS w(name)
    WHERE r.rolname IN ('anon','authenticated','service_role')
      AND pg_catalog.has_function_privilege(r.oid,to_regprocedure(w.name),'EXECUTE')
  ) THEN RETURN false; END IF;
  -- RLS by itself is not enough; deny inherited and direct SQL privileges.
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles r
    WHERE r.rolname IN ('anon','authenticated','service_role')
      AND (
        pg_catalog.has_table_privilege(r.oid,'public."BankAllocationClaim"',
          'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR
        pg_catalog.has_table_privilege(r.oid,'public."BankAllocationClaimHistory"',
          'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR
        pg_catalog.has_sequence_privilege(r.oid,'public."BankAllocationClaim_id_seq"',
          'USAGE,SELECT,UPDATE') OR
        pg_catalog.has_sequence_privilege(r.oid,'public."BankAllocationClaimHistory_id_seq"',
          'USAGE,SELECT,UPDATE')
      )
  ) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."BankAllocationClaim" c
    JOIN public."BankTransaction" b ON b.id=c."bankTransactionId"
    JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
    WHERE c."companyId"<>ba."companyId") THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialEventPayment" p
    JOIN public."BankTransaction" b ON b.id=p."bankTransactionId"
    WHERE p.status='CONFIRMED' GROUP BY p."bankTransactionId"
    HAVING sum(p.amount)>max(abs(b.amount)) OR min(p.amount)<=0) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialEventPayment" p
    JOIN public."FinancialEvent" e ON e.id=p."eventId"
    JOIN public."BankTransaction" b ON b.id=p."bankTransactionId"
    JOIN public."BankAccount" ba ON ba.id=b."bankAccountId"
    LEFT JOIN public."BankAllocationClaim" c ON c."bankTransactionId"=b.id
    WHERE p.status='CONFIRMED' AND
      (e."companyId"<>ba."companyId" OR c."companyId" IS DISTINCT FROM ba."companyId" OR
       c.kind IS DISTINCT FROM 'ORDINARY' OR c."ownerFamily" IS DISTINCT FROM 'EVENT_PAYMENT_LEDGER' OR
       c."ownerKey" IS DISTINCT FROM b.id::text)) THEN RETURN false; END IF;
  IF EXISTS(SELECT 1 FROM public."FinancialReconciliationParticipant" p
    JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
    LEFT JOIN public."BankAllocationClaim" c ON
      c."bankTransactionId"=(CASE WHEN p."sourceKey"~'^[1-9][0-9]{0,9}$'
                                  THEN CASE WHEN p."sourceKey"::numeric<=2147483647
                                            THEN p."sourceKey"::integer ELSE NULL END
                                  ELSE NULL END)
    WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION' AND
      (c."companyId" IS DISTINCT FROM r."companyId" OR
       c.kind IS DISTINCT FROM 'ORDINARY' OR
       c."ownerFamily" IS DISTINCT FROM
          (CASE WHEN r."reconciliationType"='BANK_TO_FINANCIAL_EVENT'
                THEN 'EVENT_PAYMENT_LEDGER' ELSE 'RECONCILIATION' END) OR
       c."ownerKey" IS DISTINCT FROM
          (CASE WHEN r."reconciliationType"='BANK_TO_FINANCIAL_EVENT'
                THEN p."sourceKey" ELSE r.id::text END))) THEN RETURN false; END IF;
  -- No released claim may have any confirmed bank owner. An active claim
  -- must have at least one confirmed owner. This also detects missing release.
  IF EXISTS (
    SELECT 1 FROM public."BankAllocationClaim" c
    WHERE (c."state"='RELEASED' AND (
        EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m
          WHERE m."bankTransactionId"=c."bankTransactionId"
            AND NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id)) OR EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
          WHERE p."bankTransactionId"=c."bankTransactionId" AND p.status='CONFIRMED') OR
        EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
          JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
          WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION'
            AND p."sourceKey"=c."bankTransactionId"::text)
      )) OR (c."state"='ACTIVE' AND NOT (
        EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" m
          WHERE m."bankTransactionId"=c."bankTransactionId"
            AND NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" z WHERE z."reversalOfId"=m.id)) OR EXISTS (SELECT 1 FROM public."FinancialEventPayment" p
          WHERE p."bankTransactionId"=c."bankTransactionId" AND p.status='CONFIRMED') OR
        EXISTS (SELECT 1 FROM public."FinancialReconciliationParticipant" p
          JOIN public."FinancialReconciliation" r ON r.id=p."reconciliationId"
          WHERE r.status='CONFIRMED' AND p."sourceType"='BANK_TRANSACTION'
            AND p."sourceKey"=c."bankTransactionId"::text)
      ))
  ) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public."BankAllocationClaim" c WHERE NOT EXISTS (
    SELECT 1 FROM public."BankAllocationClaimHistory" h
    WHERE h."bankTransactionId"=c."bankTransactionId"
      AND h."id"=(SELECT max(h2."id") FROM public."BankAllocationClaimHistory" h2
                    WHERE h2."bankTransactionId"=c."bankTransactionId")
      AND h."toState"=c."state" AND h."ownerFamily"=c."ownerFamily"
      AND h."ownerKey"=c."ownerKey"
  )) THEN RETURN false; END IF;
  RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END
$function$;
DO $verify$ BEGIN IF NOT public.gloggt_bank_claim_guard_ready_v1() THEN RAISE EXCEPTION 'A03_NEW_GUARD_NOT_READY'; END IF; END $verify$;
-- Persist only the new synthetic bank source; leave the loan history untouched.
DO $fixture$
DECLARE b integer;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public."FamilyLoanLedgerAccount" WHERE id=2 AND "companyId"=1000000001 AND "parentPersonId"=330 AND "childPersonId"=331) THEN RAISE EXCEPTION 'A03_TEST_LOAN_MISSING'; END IF;
 IF (SELECT COALESCE(sum(CASE WHEN kind IN ('OPENING_BALANCE','ADVANCE') THEN "amountIsk" WHEN kind='REPAYMENT' THEN -"amountIsk" ELSE NULL END),0) FROM public."FamilyLoanLedgerMovement" WHERE "loanId"=2 AND "companyId"=1000000001) <> 75000 OR EXISTS (SELECT 1 FROM public."FamilyLoanLedgerMovement" WHERE "loanId"=2 AND kind='REVERSAL') THEN RAISE EXCEPTION 'A03_BASELINE_CHANGED'; END IF;
 IF EXISTS (SELECT 1 FROM public."BankTransaction" WHERE "bankAccountId"=1000000001 AND reference='A03-TEST-20261201') THEN RAISE EXCEPTION 'A03_FIXTURE_ALREADY_EXISTS'; END IF;
 INSERT INTO public."BankTransaction" ("bankAccountId",date,text,amount,reference,status,"updatedAt") VALUES(1000000001,'2026-12-01','GERVIGOGN - A03 repayment',20000,'A03-TEST-20261201','UNRECONCILED',now()) RETURNING id INTO b;
 IF NOT public.gloggt_bank_claim_guard_ready_v1() THEN RAISE EXCEPTION 'A03_GUARD_AFTER_FIXTURE'; END IF;
 RAISE NOTICE 'A03 synthetic bank transaction id: %',b;
END $fixture$;
COMMIT;
SELECT public.gloggt_bank_claim_guard_ready_v1() AS a03_guard_ready;
SELECT id,amount,status,reference FROM public."BankTransaction" WHERE "bankAccountId"=1000000001 AND reference='A03-TEST-20261201';
