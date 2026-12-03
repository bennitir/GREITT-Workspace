-- Approved Preview project only: rfvuzcchsaamrykpdiqm. Run after G01 schema stage.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
DO $guard$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR
 NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='gloggt_preview_runtime' AND NOT rolsuper AND NOT rolbypassrls)
 THEN RAISE EXCEPTION 'Unexpected Preview owner/runtime'; END IF;
END $guard$;

-- Migration-only ownership handoff. Existing membership SET=false is restored
-- before commit; runtime membership and BYPASSRLS are never changed.
GRANT gloggt_preview_auth_owner TO postgres WITH SET TRUE GRANTED BY postgres;
DO $ownership$ BEGIN
 PERFORM set_config('gloggt.g01_owner_had_create',has_schema_privilege('gloggt_preview_auth_owner','public','CREATE')::text,true);
 IF NOT has_schema_privilege('gloggt_preview_auth_owner','public','CREATE') THEN
  GRANT CREATE ON SCHEMA public TO gloggt_preview_auth_owner;
 END IF;
END $ownership$;

-- Reuse the existing hashed-session authenticator. These helpers authorize only;
-- they do not authenticate a new identity or expose credentials.
-- Existing definer can read identity/accessRole/reconcile; add only the five
-- capability columns needed to evaluate the unchanged application policy.
GRANT SELECT ("canPrepareBookkeeping","canReviewBookkeeping","canApproveExpenses","canBookEntries","canManageCompanySettings")
 ON public."UserCompany" TO gloggt_preview_auth_owner;
CREATE FUNCTION public.gloggt_g01_actor(p_company integer) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,extensions AS $$
 SELECT "userId" FROM public.gloggt_preview_auth_context(p_company) LIMIT 1
$$;
CREATE FUNCTION public.gloggt_g01_capability(p_company integer,p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,extensions AS $$
 SELECT EXISTS(SELECT 1 FROM public."UserCompany" uc JOIN public."User" u ON u.id=uc."userId"
 WHERE uc."companyId"=p_company AND uc."userId"=public.gloggt_g01_actor(p_company)
 AND uc."isActive" AND u."isActive" AND (u.role='ADMIN' OR (uc."accessRole"<>'VIEWER' AND
 CASE p_kind WHEN 'MANAGE' THEN uc."canManageCompanySettings"
 WHEN 'REVIEW' THEN uc."canPrepareBookkeeping" OR uc."canReviewBookkeeping" OR uc."canManageCompanySettings"
 WHEN 'WRITE' THEN uc."canPrepareBookkeeping" OR uc."canReviewBookkeeping" OR uc."canReconcileBookkeeping"
 OR uc."canApproveExpenses" OR uc."canBookEntries" OR uc."canManageCompanySettings" ELSE false END)))
$$;
CREATE FUNCTION public.gloggt_g01_member(p_company integer,p_user integer,p_active boolean) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,extensions AS $$
 SELECT public.gloggt_preview_can_access_company(p_company) AND EXISTS(
 SELECT 1 FROM public."UserCompany" uc JOIN public."User" u ON u.id=uc."userId"
 WHERE uc."companyId"=p_company AND u.id=p_user AND (NOT p_active OR (uc."isActive" AND u."isActive")))
$$;
ALTER FUNCTION public.gloggt_g01_actor(integer) OWNER TO gloggt_preview_auth_owner;
ALTER FUNCTION public.gloggt_g01_capability(integer,text) OWNER TO gloggt_preview_auth_owner;
ALTER FUNCTION public.gloggt_g01_member(integer,integer,boolean) OWNER TO gloggt_preview_auth_owner;
SET LOCAL ROLE gloggt_preview_auth_owner;
REVOKE ALL ON FUNCTION public.gloggt_g01_actor(integer),public.gloggt_g01_capability(integer,text),public.gloggt_g01_member(integer,integer,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gloggt_g01_actor(integer),public.gloggt_g01_capability(integer,text),public.gloggt_g01_member(integer,integer,boolean) TO gloggt_preview_runtime;
REVOKE EXECUTE ON FUNCTION public.gloggt_preview_login(text,text,text,timestamptz),public.gloggt_preview_logout(text),public.gloggt_preview_auth_context(integer),public.gloggt_preview_can_access_company(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gloggt_preview_login(text,text,text,timestamptz),public.gloggt_preview_logout(text),public.gloggt_preview_auth_context(integer),public.gloggt_preview_can_access_company(integer) TO gloggt_preview_runtime;
RESET ROLE;
DO $ownership$ BEGIN
 IF current_setting('gloggt.g01_owner_had_create')='false' THEN
  REVOKE CREATE ON SCHEMA public FROM gloggt_preview_auth_owner;
 END IF;
END $ownership$;
GRANT gloggt_preview_auth_owner TO postgres WITH SET FALSE GRANTED BY postgres;

-- Only non-secret user columns; Prisma's Preview client always omits passwordHash.
GRANT SELECT (id,name,email,role,"isActive","mustChangePassword","createdAt","updatedAt") ON public."User" TO gloggt_preview_runtime;
CREATE POLICY gloggt_g01_user_read ON public."User" FOR SELECT TO gloggt_preview_runtime
 USING(public.gloggt_g01_member(NULLIF(current_setting('gloggt.preview_company_id',true),'')::integer,id,false));
GRANT SELECT ON public."UserCompany" TO gloggt_preview_runtime;
CREATE POLICY gloggt_g01_membership_read ON public."UserCompany" FOR SELECT TO gloggt_preview_runtime
 USING(public.gloggt_preview_can_access_company("companyId") AND
 ("userId"=public.gloggt_g01_actor("companyId") OR public.gloggt_g01_capability("companyId",'WRITE')));
ALTER TABLE public."UserSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."UserSettings" FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public."UserSettings" FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public."UserSettings" TO gloggt_preview_runtime;
CREATE POLICY gloggt_g01_settings_read ON public."UserSettings" FOR SELECT TO gloggt_preview_runtime
 USING("userId"=public.gloggt_g01_actor(NULLIF(current_setting('gloggt.preview_company_id',true),'')::integer));

GRANT SELECT,INSERT,UPDATE ON public."CompanyDataRequestSettings",public."CompanyMessage",public."CompanyTask" TO gloggt_preview_runtime;
GRANT USAGE ON SEQUENCE public."CompanyMessage_id_seq",public."CompanyTask_id_seq" TO gloggt_preview_runtime;
CREATE POLICY gloggt_g01_request_read ON public."CompanyDataRequestSettings" FOR SELECT TO gloggt_preview_runtime
 USING(public.gloggt_g01_capability("companyId",'WRITE'));
CREATE POLICY gloggt_g01_request_insert ON public."CompanyDataRequestSettings" FOR INSERT TO gloggt_preview_runtime
 WITH CHECK(public.gloggt_g01_capability("companyId",'MANAGE') AND NOT "automaticReminders" AND
 ("recipientUserId" IS NULL OR public.gloggt_g01_member("companyId","recipientUserId",true)));
CREATE POLICY gloggt_g01_request_update ON public."CompanyDataRequestSettings" FOR UPDATE TO gloggt_preview_runtime
 USING(public.gloggt_g01_capability("companyId",'MANAGE'))
 WITH CHECK(public.gloggt_g01_capability("companyId",'MANAGE') AND NOT "automaticReminders" AND
 ("recipientUserId" IS NULL OR public.gloggt_g01_member("companyId","recipientUserId",true)));
CREATE POLICY gloggt_g01_message_read ON public."CompanyMessage" FOR SELECT TO gloggt_preview_runtime
 USING(public.gloggt_preview_can_access_company("companyId") AND
 ("recipientUserId"=public.gloggt_g01_actor("companyId") OR "createdByUserId"=public.gloggt_g01_actor("companyId") OR public.gloggt_g01_capability("companyId",'WRITE')));
CREATE POLICY gloggt_g01_message_insert ON public."CompanyMessage" FOR INSERT TO gloggt_preview_runtime
 WITH CHECK(public.gloggt_g01_capability("companyId",'WRITE') AND "createdByUserId"=public.gloggt_g01_actor("companyId")
 AND public.gloggt_g01_member("companyId","recipientUserId",true) AND "emailDeliveryStatus"='NOT_REQUESTED'
 AND "emailAttemptedAt" IS NULL AND "emailAcceptedAt" IS NULL AND "emailProviderMessageId" IS NULL);
CREATE POLICY gloggt_g01_message_update ON public."CompanyMessage" FOR UPDATE TO gloggt_preview_runtime
 USING("recipientUserId"=public.gloggt_g01_actor("companyId") AND public.gloggt_g01_member("companyId","recipientUserId",true))
 WITH CHECK("recipientUserId"=public.gloggt_g01_actor("companyId") AND public.gloggt_g01_member("companyId","recipientUserId",true));
CREATE POLICY gloggt_g01_task_read ON public."CompanyTask" FOR SELECT TO gloggt_preview_runtime
 USING(public.gloggt_preview_can_access_company("companyId"));
CREATE POLICY gloggt_g01_task_insert ON public."CompanyTask" FOR INSERT TO gloggt_preview_runtime
 WITH CHECK(public.gloggt_g01_capability("companyId",'WRITE') AND status='OPEN' AND
 ("createdByUserId" IS NULL OR "createdByUserId"=public.gloggt_g01_actor("companyId")));
CREATE POLICY gloggt_g01_task_update ON public."CompanyTask" FOR UPDATE TO gloggt_preview_runtime
 USING(public.gloggt_preview_can_access_company("companyId")) WITH CHECK(public.gloggt_preview_can_access_company("companyId"));

-- Invoker triggers cannot bypass RLS. Mailbox rights never become content-edit rights.
CREATE FUNCTION public.gloggt_g01_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,extensions AS $$
BEGIN
 IF current_user <> 'gloggt_preview_runtime' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW."companyId" IS DISTINCT FROM OLD."companyId" THEN RAISE EXCEPTION 'G01_IMMUTABLE_COMPANY'; END IF;
 IF TG_TABLE_NAME='CompanyMessage' THEN
  IF TG_OP='UPDATE' AND (to_jsonb(NEW)-ARRAY['readAt','archivedAt','trashedAt','updatedAt']) IS DISTINCT FROM
    (to_jsonb(OLD)-ARRAY['readAt','archivedAt','trashedAt','updatedAt']) THEN RAISE EXCEPTION 'G01_IMMUTABLE_MESSAGE'; END IF;
  IF TG_OP='INSERT' AND NEW."taskId" IS NOT NULL AND (NEW."requestKind" IS DISTINCT FROM 'MANUAL' OR NEW."requestKey" IS NULL OR NOT EXISTS(
   SELECT 1 FROM public."CompanyTask" t JOIN public."CompanyDataRequestSettings" s ON s."companyId"=t."companyId"
   WHERE t.id=NEW."taskId" AND t."companyId"=NEW."companyId" AND t.status='OPEN'
   AND t."dataRequestStatus" IN ('REQUESTED','NEEDS_MORE') AND s."recipientUserId"=NEW."recipientUserId"))
  THEN RAISE EXCEPTION 'G01_INVALID_REQUEST'; END IF;
 ELSIF TG_TABLE_NAME='CompanyTask' AND TG_OP='UPDATE' THEN
  IF NEW.id<>OLD.id OR NEW."createdByUserId" IS DISTINCT FROM OLD."createdByUserId" THEN RAISE EXCEPTION 'G01_IMMUTABLE_TASK'; END IF;
  -- setCompanyTaskCompleted can set OPEN/COMPLETED; no G01 action sets CANCELLED.
  -- Non-writers cannot change status at all (the full-row comparison below).
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('OPEN','COMPLETED') THEN RAISE EXCEPTION 'G01_TASK_STATUS_DENIED'; END IF;
  IF NEW."dataRequestStatus" IN ('ACCEPTED','NEEDS_MORE') AND
   (NEW."dataRequestStatus" IS DISTINCT FROM OLD."dataRequestStatus" OR NEW."dataReviewedAt" IS DISTINCT FROM OLD."dataReviewedAt"
    OR NEW."dataReviewedByUserId" IS DISTINCT FROM OLD."dataReviewedByUserId") AND
   (OLD."dataRequestStatus"='NONE' OR NOT public.gloggt_g01_capability(NEW."companyId",'REVIEW')
    OR NEW."dataReviewedByUserId" IS DISTINCT FROM public.gloggt_g01_actor(NEW."companyId") OR NEW."dataReviewedAt" IS NULL)
  THEN RAISE EXCEPTION 'G01_REVIEW_DENIED'; END IF;
  -- Matches markTaskDataSubmitted: it excludes NONE but does not filter the
  -- task's status or forbid re-submission after ACCEPTED. Preserve that policy.
  IF NOT public.gloggt_g01_capability(NEW."companyId",'WRITE') AND (
   OLD."dataRequestStatus"='NONE' OR NEW."dataRequestStatus"<>'CLIENT_SUBMITTED'
   OR NEW."clientSubmittedAt" IS NULL
   OR NEW."clientSubmittedByUserId" IS DISTINCT FROM public.gloggt_g01_actor(NEW."companyId")
   OR NEW."dataReviewedAt" IS NOT NULL OR NEW."dataReviewedByUserId" IS NOT NULL
   OR (to_jsonb(NEW)-ARRAY['dataRequestStatus','clientSubmittedAt','clientSubmittedByUserId','dataReviewedAt','dataReviewedByUserId','updatedAt']) IS DISTINCT FROM
      (to_jsonb(OLD)-ARRAY['dataRequestStatus','clientSubmittedAt','clientSubmittedByUserId','dataReviewedAt','dataReviewedByUserId','updatedAt']))
  THEN RAISE EXCEPTION 'G01_TASK_WRITE_DENIED'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.gloggt_g01_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER gloggt_g01_message_guard BEFORE INSERT OR UPDATE ON public."CompanyMessage" FOR EACH ROW EXECUTE FUNCTION public.gloggt_g01_guard();
CREATE TRIGGER gloggt_g01_task_guard BEFORE UPDATE ON public."CompanyTask" FOR EACH ROW EXECUTE FUNCTION public.gloggt_g01_guard();
CREATE TRIGGER gloggt_g01_request_guard BEFORE UPDATE ON public."CompanyDataRequestSettings" FOR EACH ROW EXECUTE FUNCTION public.gloggt_g01_guard();

-- Existing company-card/layout read dependencies, no write grants.
DO $reads$
DECLARE tbl text;
BEGIN
 FOREACH tbl IN ARRAY ARRAY['CompanyModule','CompanyActivity','OperationalLocation'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',tbl);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',tbl);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon,authenticated',tbl);
  EXECUTE format('GRANT SELECT ON public.%I TO gloggt_preview_runtime',tbl);
  EXECUTE format('CREATE POLICY gloggt_g01_company_read ON public.%I FOR SELECT TO gloggt_preview_runtime USING(public.gloggt_preview_can_access_company("companyId"))',tbl);
 END LOOP;
END $reads$;
COMMIT;
