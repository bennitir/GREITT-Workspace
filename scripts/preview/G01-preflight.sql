\set ON_ERROR_STOP on
SELECT current_database(), current_user, version();
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin FROM pg_roles
WHERE rolname IN ('gloggt_preview_runtime','gloggt_preview_auth_owner','anon','authenticated','service_role');
SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner) AS owner
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('CompanyDataRequestSettings','CompanyMessage','CompanyTask');
SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns
WHERE table_schema='public' AND (table_name='CompanyDataRequestSettings' OR
(table_name='CompanyMessage' AND column_name IN ('taskId','requestKind','requestKey','emailDeliveryStatus','emailRecipient','emailError','emailAttemptedAt','emailAcceptedAt','emailProviderMessageId')));
SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN ('CompanyTask','CompanyMessage','CompanyDataRequestSettings');
SELECT conname,convalidated,pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid IN ('public."CompanyMessage"'::regclass,'public."CompanyTask"'::regclass,to_regclass('public."CompanyDataRequestSettings"'));
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies
WHERE schemaname='public' AND tablename IN ('CompanyDataRequestSettings','CompanyMessage','CompanyTask','Company','User','UserCompany');
SELECT table_name,grantee,privilege_type FROM information_schema.role_table_grants
WHERE table_schema='public' AND table_name IN ('CompanyDataRequestSettings','CompanyMessage','CompanyTask','User','UserCompany','Session','UserSettings');
SELECT c.relname,has_table_privilege('gloggt_preview_runtime',c.oid,'SELECT') AS can_select,
has_table_privilege('gloggt_preview_runtime',c.oid,'INSERT') AS can_insert,
has_table_privilege('gloggt_preview_runtime',c.oid,'UPDATE') AS can_update
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'
AND c.relname IN ('CompanyMessage','CompanyTask','User','UserCompany','Session','UserSettings');
SELECT to_regclass('public._prisma_migrations') AS prisma_history;
SELECT proname,pg_get_functiondef(oid) FROM pg_proc
WHERE pronamespace='public'::regnamespace AND proname IN ('gloggt_preview_can_access_company','gloggt_preview_auth_context');
