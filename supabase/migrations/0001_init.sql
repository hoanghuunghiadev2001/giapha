-- Gia phả: lược đồ nhiều dòng họ (multi-tenant) + Row Level Security
-- Chạy trong Supabase SQL Editor, hoặc `supabase db push`.

create extension if not exists unaccent;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- unaccent() không IMMUTABLE nên không dùng được trong cột generated / index.
create or replace function public.immutable_unaccent(t text)
returns text language sql immutable parallel safe strict
as $$ select public.unaccent('public.unaccent'::regdictionary, replace(replace(t, 'đ', 'd'), 'Đ', 'D')) $$;

-- ---------- Kiểu liệt kê ----------
create type clan_visibility as enum ('private', 'link', 'public');
create type member_role as enum ('admin', 'editor', 'member');
create type gender as enum ('male', 'female', 'unknown');
create type calendar_kind as enum ('solar', 'lunar');
create type date_precision as enum ('exact', 'month', 'year', 'about');
create type union_kind as enum ('primary', 'secondary', 'other');
create type child_kind as enum ('biological', 'adopted', 'heir');

-- ---------- Dòng họ ----------
create table clans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,62}$'),
  name text not null,
  han_name text,
  origin text,
  intro text,
  visibility clan_visibility not null default 'private',
  -- 'death_day' = giỗ đúng ngày mất; 'eve' = ngày tiên thường (trước 1 ngày)
  anniversary_rule text not null default 'death_day' check (anniversary_rule in ('death_day', 'eve')),
  plan text not null default 'free',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table clan_members (
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role member_role not null default 'member',
  branch_id uuid,          -- biên tập viên phụ trách chi nào (null = cả họ)
  person_id uuid,          -- hồ sơ của chính người dùng trong cây
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (clan_id, user_id)
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  parent_id uuid references branches(id) on delete set null,
  name text not null,
  founder_id uuid,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Người ----------
create table persons (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  full_name text not null check (length(full_name) between 1 and 200),
  taboo_name text,          -- tên húy
  posthumous_name text,     -- tên thụy
  han_name text,            -- chữ Hán
  gender gender not null default 'unknown',
  generation int check (generation between 1 and 99),
  birth_order int,          -- thứ tự trong anh chị em
  is_living boolean not null default true,
  is_outside_clan boolean not null default false, -- dâu, rể
  birth_year int, birth_month int, birth_day int,
  birth_calendar calendar_kind not null default 'solar',
  birth_precision date_precision not null default 'exact',
  birth_place text,
  death_year int, death_month int, death_day int,
  death_calendar calendar_kind not null default 'lunar',
  death_lunar_leap boolean not null default false,
  death_precision date_precision not null default 'exact',
  burial_place text,
  burial_lat double precision, burial_lng double precision,
  occupation text,
  biography text,
  avatar_url text,
  privacy text not null default 'members' check (privacy in ('self', 'family', 'members', 'public')),
  search_name text generated always as (lower(public.immutable_unaccent(full_name))) stored,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index persons_clan_idx on persons (clan_id);
create index persons_search_idx on persons using gin (search_name gin_trgm_ops);

alter table branches add constraint branches_founder_fk foreign key (founder_id) references persons(id) on delete set null;
alter table clan_members add constraint clan_members_person_fk foreign key (person_id) references persons(id) on delete set null;
alter table clan_members add constraint clan_members_branch_fk foreign key (branch_id) references branches(id) on delete set null;

-- Hôn nhân: một người có thể có nhiều vợ/chồng (chính thất, kế thất...)
create table unions (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  partner_a uuid not null references persons(id) on delete cascade, -- thường là người trong họ
  partner_b uuid not null references persons(id) on delete cascade,
  kind union_kind not null default 'primary',
  sort_order int not null default 1,
  married_year int,
  ended_year int,
  check (partner_a <> partner_b)
);
create index unions_clan_idx on unions (clan_id);

-- Cha mẹ - con: mỗi dòng là một cặp (cha hoặc mẹ, con)
create table parent_child (
  clan_id uuid not null references clans(id) on delete cascade,
  parent_id uuid not null references persons(id) on delete cascade,
  child_id uuid not null references persons(id) on delete cascade,
  kind child_kind not null default 'biological',
  primary key (parent_id, child_id),
  check (parent_id <> child_id)
);
create index parent_child_clan_idx on parent_child (clan_id);
create index parent_child_child_idx on parent_child (child_id);

-- Sự kiện trong đời
create table life_events (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  kind text not null default 'other',
  title text not null,
  year int, month int, day int,
  calendar calendar_kind not null default 'solar',
  precision date_precision not null default 'exact',
  place text,
  description text,
  source text,
  created_at timestamptz not null default now()
);
create index life_events_person_idx on life_events (person_id);

-- Link chia sẻ (xem không cần đăng nhập)
create table share_links (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/', '-_'),
  scope text not null default 'clan' check (scope in ('clan', 'branch', 'person')),
  target_id uuid,
  hide_living boolean not null default true,
  expires_at timestamptz,
  revoked boolean not null default false,
  views int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Nhật ký thay đổi
create table audit_log (
  id bigint generated always as identity primary key,
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Hàm phân quyền ----------
create or replace function public.clan_role(c uuid)
returns member_role language sql stable security definer set search_path = public
as $$ select role from clan_members where clan_id = c and user_id = auth.uid() and approved $$;

create or replace function public.can_read_clan(c uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from clan_members where clan_id = c and user_id = auth.uid() and approved)
      or exists (select 1 from clans where id = c and visibility = 'public')
$$;

create or replace function public.can_edit_clan(c uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.clan_role(c) in ('admin', 'editor'), false) $$;

-- Tạo dòng họ: người tạo thành quản trị
create or replace function public.create_clan(p_slug text, p_name text, p_origin text default null)
returns uuid language plpgsql security definer set search_path = public
as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  insert into clans (slug, name, origin, created_by) values (p_slug, p_name, p_origin, auth.uid())
  returning id into new_id;
  insert into clan_members (clan_id, user_id, role, approved) values (new_id, auth.uid(), 'admin', true);
  return new_id;
end $$;

-- Tìm người không dấu, gõ sai nhẹ
create or replace function public.search_persons(c uuid, q text)
returns setof persons language sql stable
as $$
  select * from persons
  where clan_id = c and search_name % lower(public.immutable_unaccent(q))
     or (clan_id = c and search_name like '%' || lower(public.immutable_unaccent(q)) || '%')
  order by similarity(search_name, lower(public.immutable_unaccent(q))) desc
  limit 50
$$;

-- ---------- RLS ----------
alter table clans enable row level security;
alter table clan_members enable row level security;
alter table branches enable row level security;
alter table persons enable row level security;
alter table unions enable row level security;
alter table parent_child enable row level security;
alter table life_events enable row level security;
alter table share_links enable row level security;
alter table audit_log enable row level security;

create policy clans_read on clans for select using (public.can_read_clan(id));
create policy clans_update on clans for update using (public.clan_role(id) = 'admin');
create policy clans_delete on clans for delete using (public.clan_role(id) = 'admin');
-- Tạo dòng họ đi qua hàm create_clan (security definer).

create policy members_read on clan_members for select
  using (user_id = auth.uid() or public.can_read_clan(clan_id));
create policy members_request on clan_members for insert
  with check (user_id = auth.uid() and role = 'member' and approved = false);
create policy members_admin on clan_members for all
  using (public.clan_role(clan_id) = 'admin') with check (public.clan_role(clan_id) = 'admin');

-- Bảng dữ liệu gia phả: đọc nếu là thành viên (hoặc họ công khai), sửa nếu admin/editor
do $$
declare t text;
begin
  foreach t in array array['branches', 'persons', 'unions', 'parent_child', 'life_events'] loop
    execute format('create policy %1$s_read on %1$s for select using (public.can_read_clan(clan_id))', t);
    execute format('create policy %1$s_write on %1$s for all using (public.can_edit_clan(clan_id)) with check (public.can_edit_clan(clan_id))', t);
  end loop;
end $$;

create policy share_links_admin on share_links for all
  using (public.can_edit_clan(clan_id)) with check (public.can_edit_clan(clan_id));
create policy audit_read on audit_log for select using (public.clan_role(clan_id) = 'admin');

-- Quan hệ phải cùng một dòng họ
create or replace function public.check_same_clan() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'parent_child' then
    if (select count(distinct clan_id) from persons where id in (new.parent_id, new.child_id)) <> 1
       or (select clan_id from persons where id = new.child_id) <> new.clan_id then
      raise exception 'Cha mẹ và con phải thuộc cùng dòng họ';
    end if;
  else
    if (select count(distinct clan_id) from persons where id in (new.partner_a, new.partner_b)) <> 1
       or (select clan_id from persons where id = new.partner_a) <> new.clan_id then
      raise exception 'Vợ chồng phải thuộc cùng dòng họ';
    end if;
  end if;
  return new;
end $$;
create trigger parent_child_same_clan before insert or update on parent_child for each row execute function public.check_same_clan();
create trigger unions_same_clan before insert or update on unions for each row execute function public.check_same_clan();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger persons_touch before update on persons for each row execute function public.touch_updated_at();
