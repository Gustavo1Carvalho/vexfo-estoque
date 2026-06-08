
-- Drop role-based policies
DROP POLICY IF EXISTS "equip_delete_admin" ON public.equipamentos;
DROP POLICY IF EXISTS "equip_insert_admin_estoquista" ON public.equipamentos;
DROP POLICY IF EXISTS "equip_select_all_auth" ON public.equipamentos;
DROP POLICY IF EXISTS "equip_update_admin_estoquista_tecnico" ON public.equipamentos;

DROP POLICY IF EXISTS "mov_delete_admin" ON public.movimentacoes;
DROP POLICY IF EXISTS "mov_insert_auth" ON public.movimentacoes;
DROP POLICY IF EXISTS "mov_select_all_auth" ON public.movimentacoes;

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;

DROP POLICY IF EXISTS "roles_admin_delete" ON public.user_roles;
DROP POLICY IF EXISTS "roles_admin_update" ON public.user_roles;
DROP POLICY IF EXISTS "roles_admin_insert" ON public.user_roles;
DROP POLICY IF EXISTS "roles_select_self_or_admin" ON public.user_roles;

-- Simple permissive policies for any authenticated user
CREATE POLICY "equip_all_auth" ON public.equipamentos FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "mov_all_auth" ON public.movimentacoes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "profiles_all_auth" ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Recreate handle_new_user without role logic
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Drop role-related objects
DROP FUNCTION IF EXISTS public.has_role(uuid, app_role);
DROP FUNCTION IF EXISTS public.get_user_roles(uuid);
DROP TABLE IF EXISTS public.user_roles;
DROP TYPE IF EXISTS public.app_role;
