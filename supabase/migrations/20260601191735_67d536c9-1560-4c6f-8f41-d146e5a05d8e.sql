
-- Set search_path on trigger function (already had it; reaffirm) and others
ALTER FUNCTION public.set_updated_at() SET search_path = public;

-- Revoke EXECUTE from PUBLIC/authenticated on SECURITY DEFINER functions
-- (still callable from RLS policies because they run as table owner)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_roles(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_roles(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
