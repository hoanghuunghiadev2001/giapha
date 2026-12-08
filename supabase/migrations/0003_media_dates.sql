-- Ngày sinh âm lịch có thể rơi vào tháng nhuận
alter table persons add column if not exists birth_lunar_leap boolean not null default false;
alter table life_events add column if not exists lunar_leap boolean not null default false;

-- Ảnh đại diện, ảnh đời sống, tư liệu
create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  person_id uuid references persons(id) on delete cascade,
  path text not null,                 -- đường dẫn trong bucket 'media': <clan_id>/<person_id>/<file>
  kind text not null default 'photo' check (kind in ('avatar', 'photo', 'document')),
  caption text,
  year int,
  width int,
  height int,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists media_person_idx on media (person_id);
alter table media enable row level security;
create policy media_read on media for select using (public.can_read_clan(clan_id));
create policy media_write on media for all using (public.can_edit_clan(clan_id)) with check (public.can_edit_clan(clan_id));

-- Kho file riêng tư: chỉ thành viên dòng họ đọc được (qua link ký tạm thời)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

create policy media_files_read on storage.objects for select
  using (bucket_id = 'media' and public.can_read_clan(((storage.foldername(name))[1])::uuid));
create policy media_files_insert on storage.objects for insert
  with check (bucket_id = 'media' and public.can_edit_clan(((storage.foldername(name))[1])::uuid));
create policy media_files_delete on storage.objects for delete
  using (bucket_id = 'media' and public.can_edit_clan(((storage.foldername(name))[1])::uuid));
