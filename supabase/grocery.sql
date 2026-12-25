-- Adds the My Kitchen and Grocery List tabs.
-- Run this once, after schema.sql: SQL Editor > New query > paste > Run.

-- One row per ingredient someone has checked. The Grocery List is everything else.
create table public.kitchen_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 200),     -- "garlic", for matching
  label text not null check (char_length(label) between 1 and 200), -- "Garlic", for showing
  have boolean not null default false, -- true = they have it at home
  primary key (user_id, key)
);

-- Row level security: people can only see and change their own rows.
alter table public.kitchen_items enable row level security;
revoke all on public.kitchen_items from anon;
grant select, insert, update, delete on public.kitchen_items to authenticated;
create policy "Own kitchen only" on public.kitchen_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
