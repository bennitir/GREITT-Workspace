BEGIN;
SET LOCAL lock_timeout = '5s';

DO $$ BEGIN
  IF current_user <> 'restore_admin'
     OR current_database() <>
       'gloggt_local_own_transfer_20261123'
     OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet
     OR inet_server_port() IS DISTINCT FROM 55434
     OR current_setting('server_version_num')::int
        NOT BETWEEN 170000 AND 179999
  THEN
    RAISE EXCEPTION 'A02_WRONG_DATABASE';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public."Company"
    WHERE id=1000000001
      AND name='GLOGGT LOCAL GERVIFYRIRTAEKI'
  ) THEN
    RAISE EXCEPTION 'A02_FIXTURE_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname='restore_admin' AND rolsuper
  ) THEN
    RAISE EXCEPTION 'A02_UNVERIFIED_DEFINER';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname='gloggt_local_own_transfer_app_20261123'
      AND NOT rolsuper
      AND NOT rolbypassrls
      AND NOT rolcreatedb
      AND NOT rolcreaterole
  ) OR has_schema_privilege(
    'gloggt_local_own_transfer_app_20261123',
    'public','CREATE'
  ) THEN
    RAISE EXCEPTION 'A02_UNSAFE_RUNTIME';
  END IF;

  IF to_regclass('public."FamilyLoanLedgerAccount"') IS NOT NULL
     OR to_regclass('public."FamilyLoanLedgerMovement"') IS NOT NULL
     OR to_regprocedure('public.v03_family_actor(integer)') IS NOT NULL
  THEN
    RAISE EXCEPTION 'A02_ALREADY_INSTALLED';
  END IF;

  IF public.gloggt_bank_claim_guard_ready_v1()
     IS DISTINCT FROM true
  THEN
    RAISE EXCEPTION 'A02_V3_NOT_READY';
  END IF;
END $$;
CREATE FUNCTION public.v03_family_actor(p_company integer) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $$
  SELECT u.id FROM public."Session" s JOIN public."User" u ON u.id=s."userId"
  JOIN public."CompanyModule" m ON m."companyId"=p_company
    AND m."moduleId"='fjolskylduvidauki' AND m.enabled
  WHERE p_company=1000000001 AND u.id=1000000001 AND p_company::text=current_setting('gloggt.company_id',true)
    AND s.token=current_setting('gloggt.session_token',true)
    AND s."expiresAt">CURRENT_TIMESTAMP AND u."isActive"
    AND (u.role='ADMIN' OR EXISTS (SELECT 1 FROM public."UserCompany" uc
      WHERE uc."userId"=u.id AND uc."companyId"=p_company AND uc."isActive"
        AND uc."accessRole"='OWNER' AND uc."canReconcileBookkeeping"))
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.v03_family_actor(integer)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.v03_family_actor(integer)
TO gloggt_local_own_transfer_app_20261123;
CREATE TABLE public."FamilyLoanLedgerAccount" (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "companyId" INTEGER NOT NULL REFERENCES public."Company"(id) ON DELETE RESTRICT,
  "parentPersonId" INTEGER NOT NULL REFERENCES public."InsightEntity"(id) ON DELETE RESTRICT,
  "childPersonId" INTEGER NOT NULL REFERENCES public."InsightEntity"(id) ON DELETE RESTRICT,
  "linkedInnsynLoanId" INTEGER NULL REFERENCES public."InsightEntity"(id) ON DELETE RESTRICT,
  "vehicleEntityId" INTEGER NULL REFERENCES public."InsightEntity"(id) ON DELETE RESTRICT,
  title VARCHAR(160) NOT NULL CHECK (length(btrim(title)) > 0),
  "createdByUserId" INTEGER NOT NULL REFERENCES public."User"(id) ON DELETE RESTRICT,
  "createKey" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT family_loan_parties_different CHECK ("parentPersonId" <> "childPersonId"),
  CONSTRAINT family_loan_idempotent UNIQUE ("companyId", "createKey"),
  CONSTRAINT family_loan_company_id UNIQUE ("companyId", id)
);
CREATE INDEX family_loan_by_child ON public."FamilyLoanLedgerAccount"("companyId", "childPersonId");

CREATE TABLE public."FamilyLoanLedgerMovement" (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "companyId" INTEGER NOT NULL,
  "loanId" INTEGER NOT NULL,
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('OPENING_BALANCE','ADVANCE','REPAYMENT','REVERSAL')),
  "amountIsk" BIGINT NOT NULL CHECK ("amountIsk" BETWEEN 1 AND 9007199254740991),
  "effectiveDate" DATE NOT NULL,
  "bankTransactionId" INTEGER NULL REFERENCES public."BankTransaction"(id) ON DELETE RESTRICT,
  "reversalOfId" INTEGER NULL REFERENCES public."FamilyLoanLedgerMovement"(id) ON DELETE RESTRICT,
  note VARCHAR(240) NOT NULL CHECK (length(btrim(note)) > 0),
  "idempotencyKey" UUID NOT NULL,
  "createdByUserId" INTEGER NOT NULL REFERENCES public."User"(id) ON DELETE RESTRICT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT family_loan_movement_company_fk FOREIGN KEY ("companyId", "loanId")
    REFERENCES public."FamilyLoanLedgerAccount"("companyId",id) ON DELETE RESTRICT,
  CONSTRAINT family_loan_movement_reversal_fk CHECK (
    (kind='REVERSAL' AND "reversalOfId" IS NOT NULL AND "bankTransactionId" IS NULL) OR
    (kind <> 'REVERSAL' AND "reversalOfId" IS NULL)),
  CONSTRAINT family_loan_opening_no_bank CHECK (kind <> 'OPENING_BALANCE' OR "bankTransactionId" IS NULL),
  CONSTRAINT family_loan_movement_idempotent UNIQUE ("companyId","idempotencyKey"),
  CONSTRAINT family_loan_movement_bank_unique UNIQUE ("bankTransactionId"),
  CONSTRAINT family_loan_movement_reversal_unique UNIQUE ("reversalOfId")
);
CREATE UNIQUE INDEX family_loan_one_opening ON public."FamilyLoanLedgerMovement"("loanId") WHERE kind='OPENING_BALANCE';
CREATE INDEX family_loan_history ON public."FamilyLoanLedgerMovement"("companyId","loanId","effectiveDate",id);

CREATE FUNCTION public.v03_family_loan_account_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF public.v03_family_actor(NEW."companyId") IS DISTINCT FROM NEW."createdByUserId"
    THEN RAISE EXCEPTION 'FAMILY_LOAN_UNAUTHORIZED'; END IF;
  PERFORM 1 FROM public."InsightEntity" WHERE id IN (NEW."parentPersonId",NEW."childPersonId") ORDER BY id FOR SHARE;
  IF (SELECT count(*) FROM public."InsightEntity" WHERE id IN (NEW."parentPersonId",NEW."childPersonId")
      AND "companyId"=NEW."companyId" AND "entityType"='PERSON' AND status='ACTIVE') <> 2
    THEN RAISE EXCEPTION 'FAMILY_LOAN_PERSON_SCOPE_INVALID'; END IF;
  IF NEW."linkedInnsynLoanId" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public."InsightEntity" WHERE id=NEW."linkedInnsynLoanId"
      AND "companyId"=NEW."companyId" AND "entityType"='LOAN' AND status='ACTIVE')
    THEN RAISE EXCEPTION 'FAMILY_LOAN_INNSYN_LINK_INVALID'; END IF;
  IF NEW."vehicleEntityId" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public."InsightEntity" WHERE id=NEW."vehicleEntityId"
      AND "companyId"=NEW."companyId" AND "entityType"='VEHICLE' AND status='ACTIVE'
      AND nullif(btrim("identifierValue"),'') IS NOT NULL)
    THEN RAISE EXCEPTION 'FAMILY_LOAN_VEHICLE_LINK_INVALID'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER family_loan_account_guard BEFORE INSERT ON public."FamilyLoanLedgerAccount"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_account_guard();

CREATE FUNCTION public.v03_family_loan_movement_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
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
END $$;
CREATE TRIGGER family_loan_movement_guard BEFORE INSERT ON public."FamilyLoanLedgerMovement"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_movement_guard();

CREATE FUNCTION public.v03_family_loan_audit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_ARGV[0]='FAMILY_LOAN_MOVEMENT' THEN
    INSERT INTO public."AuditEvent"("companyId","userId","entityType","entityId",action,source,
      "parentEntityType","parentEntityId","afterData","createdAt")
    VALUES (NEW."companyId",NEW."createdByUserId",'FAMILY_LOAN_MOVEMENT',NEW.id,
      'FAMILY_LOAN_MOVEMENT_CREATED','MANUAL','FAMILY_LOAN',NEW."loanId",to_jsonb(NEW),CURRENT_TIMESTAMP);
  ELSE
    INSERT INTO public."AuditEvent"("companyId","userId","entityType","entityId",action,source,
      "afterData","createdAt")
    VALUES (NEW."companyId",NEW."createdByUserId",'FAMILY_LOAN',NEW.id,
      'FAMILY_LOAN_CREATED','MANUAL',to_jsonb(NEW),CURRENT_TIMESTAMP);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER family_loan_account_audit AFTER INSERT ON public."FamilyLoanLedgerAccount"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_audit('FAMILY_LOAN','FAMILY_LOAN_CREATED');
CREATE TRIGGER family_loan_movement_audit AFTER INSERT ON public."FamilyLoanLedgerMovement"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_audit('FAMILY_LOAN_MOVEMENT','FAMILY_LOAN_MOVEMENT_CREATED');
CREATE FUNCTION public.v03_family_loan_immutable() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN RAISE EXCEPTION 'FAMILY_LOAN_APPEND_ONLY'; END $$;
CREATE TRIGGER family_loan_account_no_mutation BEFORE UPDATE OR DELETE ON public."FamilyLoanLedgerAccount"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_immutable();
CREATE TRIGGER family_loan_movement_no_mutation BEFORE UPDATE OR DELETE ON public."FamilyLoanLedgerMovement"
FOR EACH ROW EXECUTE FUNCTION public.v03_family_loan_immutable();

ALTER TABLE public."FamilyLoanLedgerAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."FamilyLoanLedgerAccount" FORCE ROW LEVEL SECURITY;
ALTER TABLE public."FamilyLoanLedgerMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."FamilyLoanLedgerMovement" FORCE ROW LEVEL SECURITY;
CREATE POLICY family_loan_accounts_read ON public."FamilyLoanLedgerAccount"
  FOR SELECT TO gloggt_local_own_transfer_app_20261123
  USING (public.v03_family_actor("companyId") IS NOT NULL);
CREATE POLICY family_loan_accounts_insert ON public."FamilyLoanLedgerAccount"
  FOR INSERT TO gloggt_local_own_transfer_app_20261123
  WITH CHECK ("createdByUserId"=public.v03_family_actor("companyId"));
CREATE POLICY family_loan_movements_read ON public."FamilyLoanLedgerMovement"
  FOR SELECT TO gloggt_local_own_transfer_app_20261123
  USING (public.v03_family_actor("companyId") IS NOT NULL);
CREATE POLICY family_loan_movements_insert ON public."FamilyLoanLedgerMovement"
  FOR INSERT TO gloggt_local_own_transfer_app_20261123
  WITH CHECK ("createdByUserId"=public.v03_family_actor("companyId"));
REVOKE ALL ON public."FamilyLoanLedgerAccount",public."FamilyLoanLedgerMovement" FROM PUBLIC;
REVOKE ALL ON public."FamilyLoanLedgerAccount",public."FamilyLoanLedgerMovement" FROM gloggt_local_own_transfer_app_20261123;
GRANT SELECT,INSERT ON public."FamilyLoanLedgerAccount", public."FamilyLoanLedgerMovement" TO gloggt_local_own_transfer_app_20261123;
GRANT USAGE ON SEQUENCE public."FamilyLoanLedgerAccount_id_seq",public."FamilyLoanLedgerMovement_id_seq"
  TO gloggt_local_own_transfer_app_20261123;
REVOKE ALL ON FUNCTION public.v03_family_loan_account_guard(),public.v03_family_loan_movement_guard(),
  public.v03_family_loan_audit(),public.v03_family_loan_immutable() FROM PUBLIC,
  gloggt_local_own_transfer_app_20261123;
-- Verification takes place INSIDE the same transaction; a failure rolls
-- back the entire change.  No partial schema objects are committed.
DO $$ BEGIN
  IF to_regclass('public."FamilyLoanLedgerAccount"') IS NULL
     OR to_regclass('public."FamilyLoanLedgerMovement"') IS NULL
     OR (SELECT count(*) FROM pg_trigger
         WHERE NOT tgisinternal
           AND tgrelid IN ('public."FamilyLoanLedgerAccount"'::regclass,
                           'public."FamilyLoanLedgerMovement"'::regclass)) <> 6
     OR NOT EXISTS (SELECT 1 FROM pg_class
         WHERE oid='public."FamilyLoanLedgerAccount"'::regclass
           AND relrowsecurity AND relforcerowsecurity)
     OR NOT EXISTS (SELECT 1 FROM pg_class
         WHERE oid='public."FamilyLoanLedgerMovement"'::regclass
           AND relrowsecurity AND relforcerowsecurity)
     OR has_table_privilege('gloggt_local_own_transfer_app_20261123',
          'public."FamilyLoanLedgerAccount"','UPDATE')
     OR has_table_privilege('gloggt_local_own_transfer_app_20261123',
          'public."FamilyLoanLedgerMovement"','DELETE')
    THEN RAISE EXCEPTION 'FAMILY_LEDGER_SCHEMA_VERIFICATION_FAILED'; END IF;
END $$;


ALTER TABLE public."FamilyLoanLedgerMovement"
ADD CONSTRAINT a02_local_no_bank_link
CHECK ("bankTransactionId" IS NULL);

DO $patch$
DECLARE
    original_sql text;
    updated_sql text;
    old_condition text;
    new_condition text;
BEGIN
    SELECT pg_get_functiondef(
        'public.gloggt_bank_claim_guard_ready_v1()'::regprocedure
    ) INTO original_sql;

    old_condition := $old$OR
     to_regclass('public."FamilyLoanLedgerMovement"') IS NOT NULL THEN RETURN false; END IF;$old$;

    new_condition := $new$THEN RETURN false; END IF;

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
$new$;

    IF strpos(original_sql, old_condition) = 0 THEN
        RAISE EXCEPTION 'A02_V3_SOURCE_MISMATCH';
    END IF;

    updated_sql := replace(
        original_sql, old_condition, new_condition
    );

    EXECUTE updated_sql;
END
$patch$;

SELECT public.gloggt_bank_claim_guard_ready_v1()
AS v3_after_installation;

DO $verify$
BEGIN
    IF public.gloggt_bank_claim_guard_ready_v1()
       IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'A02_V3_NOT_READY';
    END IF;
END
$verify$;


COMMIT;
