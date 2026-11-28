-- =====================================================================
--  SISTEMA DE FINANZAS PERSONALES - ESQUEMA DE BASE DE DATOS (Supabase)
--  Cómo usarlo: Supabase > SQL Editor > New query > pegar TODO este
--  archivo > Run. Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. TABLAS
-- ---------------------------------------------------------------------

-- Perfil de cada usuario (indica si ya cargó los saldos iniciales)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  onboarded   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Medios de pago / cuentas: Efectivo, Mercado Pago, Cuenta bancaria
create table if not exists public.accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  kind             text not null check (kind in ('cash', 'mercadopago', 'bank')),
  name             text not null check (char_length(name) between 1 and 60),
  initial_balance  numeric(14, 2) not null default 0,
  sort_order       smallint not null default 0,
  created_at       timestamptz not null default now(),
  unique (user_id, kind)
);

-- Categorías de ingresos y gastos (cada usuario puede agregar las suyas)
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  icon        text not null default 'tag',
  color       text not null default '#64748b',
  type        text not null check (type in ('income', 'expense')),
  created_at  timestamptz not null default now(),
  unique (user_id, type, name)
);

-- Movimientos: ingresos, gastos y transferencias entre cuentas
create table if not exists public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  type               text not null check (type in ('income', 'expense', 'transfer')),
  amount             numeric(14, 2) not null check (amount > 0 and amount < 1000000000000),
  date               date not null,
  description        text not null default '' check (char_length(description) <= 200),
  category_id        uuid references public.categories (id) on delete set null,
  account_id         uuid not null references public.accounts (id) on delete cascade,
  to_account_id      uuid references public.accounts (id) on delete cascade,
  client_request_id  uuid,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- Las transferencias tienen cuenta destino; ingresos y gastos no.
  constraint transfer_has_destination check (
    (type = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (type <> 'transfer' and to_account_id is null)
  ),
  -- Las transferencias no tienen categoría (no son ingreso ni gasto).
  constraint transfer_without_category check (type <> 'transfer' or category_id is null),
  -- Protección contra envíos duplicados: el mismo formulario no se guarda dos veces.
  constraint transactions_unique_request unique (user_id, client_request_id)
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists transactions_to_account_idx on public.transactions (to_account_id);
create index if not exists transactions_category_idx on public.transactions (category_id);

-- Actualiza updated_at automáticamente al editar un movimiento
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. SALDOS CALCULADOS AUTOMÁTICAMENTE
--    saldo = saldo inicial + ingresos - gastos - transferencias enviadas
--            + transferencias recibidas
--    (security_invoker hace que la vista respete las políticas RLS)
-- ---------------------------------------------------------------------
create or replace view public.account_balances
with (security_invoker = true) as
select
  a.id,
  a.user_id,
  a.kind,
  a.name,
  a.initial_balance,
  a.sort_order,
  a.initial_balance
    + coalesce((select sum(t.amount) from public.transactions t
                where t.account_id = a.id and t.type = 'income'), 0)
    - coalesce((select sum(t.amount) from public.transactions t
                where t.account_id = a.id and t.type in ('expense', 'transfer')), 0)
    + coalesce((select sum(t.amount) from public.transactions t
                where t.to_account_id = a.id and t.type = 'transfer'), 0)
    as balance
from public.accounts a;

-- ---------------------------------------------------------------------
-- 3. SEGURIDAD (RLS): cada usuario solo ve y modifica SUS datos
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.accounts     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ACCOUNTS (se crean automáticamente; el usuario puede editar nombre y saldo inicial)
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- CATEGORIES
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated using (user_id = (select auth.uid()));

-- TRANSACTIONS: además se verifica que las cuentas y la categoría sean del mismo usuario
create or replace function public.owns_transaction_refs(p_account uuid, p_to_account uuid, p_category uuid)
returns boolean
language sql stable security invoker
set search_path = public
as $$
  select
    exists (select 1 from public.accounts where id = p_account and user_id = (select auth.uid()))
    and (p_to_account is null or exists (select 1 from public.accounts where id = p_to_account and user_id = (select auth.uid())))
    and (p_category is null or exists (select 1 from public.categories where id = p_category and user_id = (select auth.uid())));
$$;

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.owns_transaction_refs(account_id, to_account_id, category_id));
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_transaction_refs(account_id, to_account_id, category_id));
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Permisos básicos (la seguridad real la dan las políticas RLS de arriba)
revoke all on public.profiles, public.accounts, public.categories, public.transactions from anon;
revoke all on public.account_balances from anon;
grant select, update on public.profiles to authenticated;
grant select, update on public.accounts to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select on public.account_balances to authenticated;

-- ---------------------------------------------------------------------
-- 4. DATOS INICIALES DE CADA USUARIO NUEVO
--    Al registrarse se crean sus 3 cuentas y las categorías iniciales.
-- ---------------------------------------------------------------------
create or replace function public.setup_user_data(p_user uuid)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;

  insert into public.accounts (user_id, kind, name, sort_order) values
    (p_user, 'cash',        'Efectivo',        1),
    (p_user, 'mercadopago', 'Mercado Pago',    2),
    (p_user, 'bank',        'Cuenta bancaria', 3)
  on conflict (user_id, kind) do nothing;

  insert into public.categories (user_id, name, icon, color, type) values
    (p_user, 'Comida',                    'utensils',       '#f97316', 'expense'),
    (p_user, 'Supermercado',              'shopping-cart',  '#16a34a', 'expense'),
    (p_user, 'Transporte',                'bus',            '#2563eb', 'expense'),
    (p_user, 'Combustible',               'fuel',           '#ca8a04', 'expense'),
    (p_user, 'Alquiler',                  'home',           '#7c3aed', 'expense'),
    (p_user, 'Servicios',                 'zap',            '#0891b2', 'expense'),
    (p_user, 'Salidas y entretenimiento', 'party-popper',   '#db2777', 'expense'),
    (p_user, 'Compras personales',        'shopping-bag',   '#e11d48', 'expense'),
    (p_user, 'Salud',                     'heart-pulse',    '#dc2626', 'expense'),
    (p_user, 'Educación',                 'graduation-cap', '#4f46e5', 'expense'),
    (p_user, 'Otros',                     'tag',            '#64748b', 'expense'),
    (p_user, 'Sueldo',                    'briefcase',      '#15803d', 'income'),
    (p_user, 'Ventas',                    'store',          '#0d9488', 'income'),
    (p_user, 'Transferencias recibidas',  'arrow-down-left','#0284c7', 'income'),
    (p_user, 'Trabajos particulares',     'wrench',         '#9333ea', 'income'),
    (p_user, 'Otros ingresos',            'coins',          '#65a30d', 'income')
  on conflict (user_id, type, name) do nothing;
end;
$$;

revoke all on function public.setup_user_data(uuid) from public, anon, authenticated;

-- Disparador: se ejecuta solo cuando alguien se registra
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  perform public.setup_user_data(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Para usuarios que ya existían antes de ejecutar este script:
-- la app llama a esta función si no encuentra las cuentas del usuario.
create or replace function public.initialize_my_data()
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  perform public.setup_user_data(auth.uid());
end;
$$;

revoke all on function public.initialize_my_data() from public, anon;
grant execute on function public.initialize_my_data() to authenticated;

-- Crea los datos para usuarios ya registrados (si los hubiera)
do $$
declare u record;
begin
  for u in select id from auth.users loop
    perform public.setup_user_data(u.id);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. SINCRONIZACIÓN EN TIEMPO REAL ENTRE DISPOSITIVOS
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.transactions;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.accounts;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.categories;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;
