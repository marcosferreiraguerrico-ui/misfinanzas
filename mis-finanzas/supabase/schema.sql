-- =====================================================================
--  FINANZAS PERSONALES - Esquema de base de datos para Supabase
--  Ejecutar completo en: Supabase > SQL Editor > New query > Run
--  Es seguro volver a ejecutarlo (no borra datos existentes).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1) MEDIOS DE PAGO (Efectivo, Mercado Pago, Cuenta bancaria)
--    El saldo actual NO se guarda: se calcula a partir del saldo
--    inicial + movimientos. Así, editar o borrar un movimiento
--    siempre deja los saldos correctos.
-- ---------------------------------------------------------------------
create table if not exists public.accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind             text not null check (kind in ('efectivo', 'mercadopago', 'banco')),
  name             text not null check (char_length(trim(name)) between 1 and 40),
  initial_balance  numeric(14,2) not null default 0,
  position         smallint not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint accounts_user_kind_unique unique (user_id, kind),
  constraint accounts_id_user_unique unique (id, user_id)
);

-- ---------------------------------------------------------------------
-- 2) CATEGORÍAS (de ingresos y de gastos)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 40),
  type        text not null check (type in ('ingreso', 'gasto')),
  icon        text not null default 'circle-ellipsis' check (char_length(icon) <= 40),
  color       text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at  timestamptz not null default now(),
  constraint categories_user_type_name_unique unique (user_id, type, name),
  constraint categories_id_user_unique unique (id, user_id)
);

-- ---------------------------------------------------------------------
-- 3) MOVIMIENTOS (ingresos, gastos y transferencias)
--    Las claves foráneas compuestas (id, user_id) garantizan que un
--    movimiento solo pueda apuntar a cuentas y categorías del MISMO usuario.
--    client_request_id evita duplicados por doble clic / reenvíos.
-- ---------------------------------------------------------------------
create table if not exists public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type               text not null check (type in ('ingreso', 'gasto', 'transferencia')),
  amount             numeric(14,2) not null check (amount > 0),
  date               date not null,
  description        text not null default '' check (char_length(description) <= 200),
  category_id        uuid,
  account_id         uuid not null,
  to_account_id      uuid,
  client_request_id  uuid not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint transactions_request_unique unique (user_id, client_request_id),

  constraint transactions_account_fk
    foreign key (account_id, user_id) references public.accounts (id, user_id) on delete cascade,
  constraint transactions_to_account_fk
    foreign key (to_account_id, user_id) references public.accounts (id, user_id) on delete cascade,
  constraint transactions_category_fk
    foreign key (category_id, user_id) references public.categories (id, user_id) on delete restrict,

  -- Transferencia: tiene cuenta destino distinta y NO tiene categoría.
  -- Ingreso / gasto: tiene categoría y NO tiene cuenta destino.
  constraint transactions_shape_check check (
    (type = 'transferencia' and to_account_id is not null and to_account_id <> account_id and category_id is null)
    or
    (type in ('ingreso', 'gasto') and to_account_id is null and category_id is not null)
  )
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc, created_at desc);
create index if not exists transactions_category_idx on public.transactions (category_id);
create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists transactions_to_account_idx on public.transactions (to_account_id);

-- ---------------------------------------------------------------------
-- 4) Validar que la categoría coincida con el tipo de movimiento
--    (no se puede cargar un gasto con una categoría de ingreso)
-- ---------------------------------------------------------------------
create or replace function public.check_transaction_category()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  cat_type text;
begin
  if new.category_id is not null then
    select type into cat_type from public.categories where id = new.category_id and user_id = new.user_id;
    if cat_type is null or cat_type <> new.type then
      raise exception 'La categoría no corresponde al tipo de movimiento' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_check_category on public.transactions;
create trigger transactions_check_category
  before insert or update on public.transactions
  for each row execute function public.check_transaction_category();

-- ---------------------------------------------------------------------
-- 5) updated_at automático
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists transactions_updated_at on public.transactions;
create trigger transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists accounts_updated_at on public.accounts;
create trigger accounts_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 6) SEGURIDAD: Row Level Security (RLS)
--    Cada usuario solo puede ver y modificar SUS PROPIOS datos.
-- ---------------------------------------------------------------------
alter table public.accounts     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

-- accounts: ver y editar (saldo inicial / nombre). Se crean con la función de setup.
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- categories: CRUD completo sobre las propias
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated using (user_id = (select auth.uid()));

-- transactions: CRUD completo sobre los propios
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Los visitantes sin sesión no tienen ningún acceso
revoke all on public.accounts, public.categories, public.transactions from anon;

-- ---------------------------------------------------------------------
-- 7) Setup inicial de cada usuario: crea sus 3 medios de pago y
--    las categorías iniciales. La app la llama al entrar.
--    Es idempotente: si ya existen, no duplica nada.
-- ---------------------------------------------------------------------
create or replace function public.ensure_user_setup()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'No autenticado';
  end if;

  insert into public.accounts (user_id, kind, name, position) values
    (uid, 'efectivo',    'Efectivo',        0),
    (uid, 'mercadopago', 'Mercado Pago',    1),
    (uid, 'banco',       'Cuenta bancaria', 2)
  on conflict (user_id, kind) do nothing;

  -- Las categorías se crean solo la primera vez (si el usuario borra alguna, no vuelve a aparecer)
  if not exists (select 1 from public.categories where user_id = uid) then
    insert into public.categories (user_id, name, type, icon, color) values
      (uid, 'Comida',                     'gasto',   'utensils',        '#f97316'),
      (uid, 'Supermercado',               'gasto',   'shopping-cart',   '#eab308'),
      (uid, 'Transporte',                 'gasto',   'bus',             '#3b82f6'),
      (uid, 'Combustible',                'gasto',   'fuel',            '#64748b'),
      (uid, 'Alquiler',                   'gasto',   'house',           '#8b5cf6'),
      (uid, 'Servicios',                  'gasto',   'zap',             '#06b6d4'),
      (uid, 'Salidas y entretenimiento',  'gasto',   'party-popper',    '#ec4899'),
      (uid, 'Compras personales',         'gasto',   'shopping-bag',    '#a855f7'),
      (uid, 'Salud',                      'gasto',   'heart-pulse',     '#ef4444'),
      (uid, 'Educación',                  'gasto',   'graduation-cap',  '#0ea5e9'),
      (uid, 'Otros',                      'gasto',   'circle-ellipsis', '#94a3b8'),
      (uid, 'Sueldo',                     'ingreso', 'briefcase',       '#15803d'),
      (uid, 'Ventas',                     'ingreso', 'store',           '#16a34a'),
      (uid, 'Transferencias recibidas',   'ingreso', 'arrow-down-left', '#22c55e'),
      (uid, 'Trabajos particulares',      'ingreso', 'hammer',          '#65a30d'),
      (uid, 'Otros ingresos',             'ingreso', 'circle-plus',     '#4d7c0f')
    on conflict (user_id, type, name) do nothing;
  end if;
end;
$$;

revoke all on function public.ensure_user_setup() from public, anon;
grant execute on function public.ensure_user_setup() to authenticated;

-- ---------------------------------------------------------------------
-- 8) Tiempo real: para que los cambios se vean al instante en todos
--    tus dispositivos (celular y computadora abiertos a la vez).
-- ---------------------------------------------------------------------
do $$
begin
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
end;
$$;

-- Necesario para que Realtime informe correctamente las eliminaciones
alter table public.transactions replica identity full;
alter table public.categories   replica identity full;
alter table public.accounts     replica identity full;
