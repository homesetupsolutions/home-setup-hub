REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated, service_role;

-- Policies that depend on signed-in role checks must not run for anonymous visitors.
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname IN ('public', 'storage') AND roles = ARRAY['public']::name[]
    AND (coalesce(qual, '') LIKE '%has_role(%' OR coalesce(with_check, '') LIKE '%has_role(%'
      OR coalesce(qual, '') LIKE '%get_user_role(%' OR coalesce(with_check, '') LIKE '%get_user_role(%')
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

-- Regression checks: admin identity, authenticated execution, anonymous denial.
DO $$
BEGIN
  IF NOT public.has_role('c03fea97-9c06-4b3e-a42d-b32c2df3dd9d'::uuid, 'admin') THEN
    RAISE EXCEPTION 'Designated administrator must retain Admin role';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.has_role(uuid,public.app_role)', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'public.get_user_role(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated role checks must be executable';
  END IF;
  IF has_function_privilege('anon', 'public.has_role(uuid,public.app_role)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.get_user_role(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous role checks must remain blocked';
  END IF;
END $$;