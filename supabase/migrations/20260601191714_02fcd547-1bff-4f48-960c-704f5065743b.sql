
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin', 'estoquista', 'tecnico');

CREATE TYPE public.equipamento_tipo AS ENUM (
  'roteador','onu','switch','access_point','repetidor','cabo','fonte','conversor','antena','outro'
);

CREATE TYPE public.equipamento_status AS ENUM (
  'novo','usado','instalado','recolhido','defeituoso','em_manutencao','baixado'
);

CREATE TYPE public.movimentacao_tipo AS ENUM (
  'entrada','saida','ajuste','instalacao','recolhimento','manutencao'
);

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS SETOF public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id;
$$;

-- ============ TRIGGER: novo usuário => profile + role ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_first boolean;
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  );

  SELECT NOT EXISTS (SELECT 1 FROM public.user_roles) INTO is_first;

  IF is_first THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    -- papel padrão para novos usuários (admin promove depois)
    INSERT INTO public.user_roles (user_id, role)
    VALUES (
      NEW.id,
      COALESCE((NEW.raw_user_meta_data->>'role')::public.app_role, 'tecnico')
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ EQUIPAMENTOS ============
CREATE TABLE public.equipamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_interno text UNIQUE,
  patrimonio text,
  numero_serie text,
  mac_address text,
  marca text,
  modelo text NOT NULL,
  fabricante text,
  tipo public.equipamento_tipo NOT NULL DEFAULT 'outro',
  status public.equipamento_status NOT NULL DEFAULT 'novo',
  data_aquisicao date,
  valor numeric(12,2),
  observacoes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_equipamentos_status ON public.equipamentos(status);
CREATE INDEX idx_equipamentos_tipo ON public.equipamentos(tipo);
CREATE INDEX idx_equipamentos_mac ON public.equipamentos(mac_address);
CREATE INDEX idx_equipamentos_serie ON public.equipamentos(numero_serie);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipamentos TO authenticated;
GRANT ALL ON public.equipamentos TO service_role;
ALTER TABLE public.equipamentos ENABLE ROW LEVEL SECURITY;

-- ============ MOVIMENTACOES ============
CREATE TABLE public.movimentacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo public.movimentacao_tipo NOT NULL,
  equipamento_id uuid REFERENCES public.equipamentos(id) ON DELETE SET NULL,
  quantidade integer NOT NULL DEFAULT 1,
  fornecedor text,
  nota_fiscal text,
  valor_unitario numeric(12,2),
  responsavel_id uuid REFERENCES auth.users(id),
  observacao text,
  data timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_movimentacoes_data ON public.movimentacoes(data DESC);
CREATE INDEX idx_movimentacoes_tipo ON public.movimentacoes(tipo);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.movimentacoes TO authenticated;
GRANT ALL ON public.movimentacoes TO service_role;
ALTER TABLE public.movimentacoes ENABLE ROW LEVEL SECURITY;

-- ============ updated_at trigger ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_equipamentos_updated BEFORE UPDATE ON public.equipamentos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ RLS POLICIES ============
-- profiles
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- user_roles
CREATE POLICY "roles_select_self_or_admin" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "roles_admin_insert" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "roles_admin_update" ON public.user_roles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "roles_admin_delete" ON public.user_roles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- equipamentos
CREATE POLICY "equip_select_all_auth" ON public.equipamentos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "equip_insert_admin_estoquista" ON public.equipamentos
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'estoquista'));
CREATE POLICY "equip_update_admin_estoquista_tecnico" ON public.equipamentos
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'estoquista')
    OR public.has_role(auth.uid(), 'tecnico')
  );
CREATE POLICY "equip_delete_admin" ON public.equipamentos
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- movimentacoes
CREATE POLICY "mov_select_all_auth" ON public.movimentacoes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "mov_insert_auth" ON public.movimentacoes
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'estoquista')
    OR public.has_role(auth.uid(), 'tecnico')
  );
CREATE POLICY "mov_delete_admin" ON public.movimentacoes
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
