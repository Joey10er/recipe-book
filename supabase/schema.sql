-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- One row per recipe. user_id says whose it is.
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  photo text not null default '',
  details text not null default '',
  ingredients jsonb not null check (jsonb_typeof(ingredients) = 'array'),
  steps jsonb not null check (jsonb_typeof(steps) = 'array'),
  tip text not null default '',
  created_at timestamptz not null default now()
);
create index recipes_by_user on public.recipes (user_id, created_at);

-- Row level security: people can only see and change their own rows.
alter table public.recipes enable row level security;
revoke all on public.recipes from anon;
grant select, insert, update, delete on public.recipes to authenticated;
create policy "Own recipes only" on public.recipes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Counts AI clean-ups, so nobody can run up the bill.
-- No policies and no access: only the clean-recipe function can use it.
create table public.ai_uses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  used_at timestamptz not null default now()
);
create index ai_uses_by_user on public.ai_uses (user_id, used_at);
alter table public.ai_uses enable row level security;
revoke all on public.ai_uses from anon, authenticated;
grant select, insert on public.ai_uses to service_role;

-- Photo storage. Anyone with a photo's exact link can view it,
-- but people can only add and delete photos in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg']);

create policy "See own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
