-- PREVIEW ONLY. Schema phase of G01 deployment.
-- Run using the guarded endpoint commands in docs/G01.6-PREVIEW-2026-12-03.md.
-- This phase grants no runtime access; G01-runtime.sql, when appended to the
-- same reviewed migration, grants scoped runtime access. No local fixture policies.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR current_user <> 'postgres' THEN
    RAISE EXCEPTION 'Expected reviewed Preview postgres owner connection';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='gloggt_preview_runtime' AND NOT rolsuper AND NOT rolbypassrls) THEN
    RAISE EXCEPTION 'Runtime identity differs from reviewed state';
  END IF;
  IF to_regclass('public."CompanyDataRequestSettings"') IS NOT NULL OR EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='CompanyMessage'
    AND column_name IN ('taskId','requestKind','requestKey')
  ) THEN RAISE EXCEPTION 'Already/partially applied: inspect, do not replay'; END IF;
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='CompanyMessage'
    AND column_name IN ('emailDeliveryStatus','emailRecipient','emailError','emailAttemptedAt','emailAcceptedAt','emailProviderMessageId')) <> 6
  THEN RAISE EXCEPTION 'G01 email prerequisites missing'; END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename IN ('CompanyMessage','CompanyTask'))
    OR has_table_privilege('gloggt_preview_runtime','public."CompanyMessage"','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('gloggt_preview_runtime','public."CompanyTask"','SELECT,INSERT,UPDATE,DELETE')
  THEN RAISE EXCEPTION 'Access changed since review: inspect before staging'; END IF;
END $guard$;

-- Source: 20261202140000_company_data_request_settings
CREATE TABLE public."CompanyDataRequestSettings" (
    "companyId" INTEGER NOT NULL,
    "recipientUserId" INTEGER,
    "vatChecklist" TEXT NOT NULL DEFAULT '',
    "payrollChecklist" TEXT NOT NULL DEFAULT '',
    "annualChecklist" TEXT NOT NULL DEFAULT '',
    "otherChecklist" TEXT NOT NULL DEFAULT '',
    "automaticReminders" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyDataRequestSettings_pkey"
        PRIMARY KEY ("companyId"),

    CONSTRAINT "CompanyDataRequestSettings_companyId_fkey"
        FOREIGN KEY ("companyId")
        REFERENCES public."Company"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

ALTER TABLE public."CompanyDataRequestSettings"
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."CompanyDataRequestSettings"
    FROM PUBLIC;

-- Source: 20261202175500_task_message_history
ALTER TABLE public."CompanyMessage"
    ADD COLUMN "taskId" INTEGER,
    ADD COLUMN "requestKind" TEXT,
    ADD COLUMN "requestKey" TEXT;

CREATE UNIQUE INDEX "CompanyTask_id_companyId_key"
    ON public."CompanyTask"("id", "companyId");

CREATE UNIQUE INDEX "CompanyMessage_requestKey_key"
    ON public."CompanyMessage"("requestKey");

CREATE INDEX "CompanyMessage_companyId_taskId_createdAt_idx"
    ON public."CompanyMessage"(
        "companyId", "taskId", "createdAt"
    );

ALTER TABLE public."CompanyMessage"
    ADD CONSTRAINT "CompanyMessage_taskId_companyId_fkey"
    FOREIGN KEY ("taskId", "companyId")
    REFERENCES public."CompanyTask"("id", "companyId")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;

-- These are the existing Preview roles; this phase intentionally remains closed.
ALTER TABLE public."CompanyDataRequestSettings" FORCE ROW LEVEL SECURITY;
ALTER TABLE public."CompanyMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CompanyMessage" FORCE ROW LEVEL SECURITY;
ALTER TABLE public."CompanyTask" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CompanyTask" FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."CompanyDataRequestSettings", public."CompanyMessage", public."CompanyTask"
FROM PUBLIC, anon, authenticated, service_role, gloggt_preview_runtime;
DO $sequences$
DECLARE seq text;
BEGIN
  FOR seq IN SELECT pg_get_serial_sequence('public."CompanyMessage"','id')
             UNION ALL SELECT pg_get_serial_sequence('public."CompanyTask"','id') LOOP
    IF seq IS NULL THEN RAISE EXCEPTION 'Expected existing ID sequence'; END IF;
    EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM PUBLIC, anon, authenticated, service_role, gloggt_preview_runtime',seq);
  END LOOP;
END $sequences$;
-- All DDL and access changes commit together, or none do.
COMMIT;
\ir G01-preflight.sql
