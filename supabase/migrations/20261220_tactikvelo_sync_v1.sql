-- Optional private snapshot storage. No access is granted to anonymous callers.
-- Apply only to the intended TactikVelo project after inspecting its schema.
begin;
create table public.tactikvelo_sync_v1 (
  owner uuid primary key references auth.users(id) on delete cascade,
  generation uuid not null default gen_random_uuid(),
  revision integer not null check (revision between 1 and 2147483647),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot->>'format' is not distinct from 'tactikvelo-backup'
    and snapshot->>'version' is not distinct from '1'
    and octet_length(snapshot::text) <= 8388608
  ),
  updated_at timestamptz not null default now()
);
alter table public.tactikvelo_sync_v1 enable row level security;
revoke all on public.tactikvelo_sync_v1 from public, anon, authenticated;
grant select, insert, update, delete on public.tactikvelo_sync_v1 to authenticated;
create policy tv_sync_select on public.tactikvelo_sync_v1 for select to authenticated using ((select auth.uid()) = owner);
create policy tv_sync_insert on public.tactikvelo_sync_v1 for insert to authenticated with check ((select auth.uid()) = owner);
create policy tv_sync_update on public.tactikvelo_sync_v1 for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy tv_sync_delete on public.tactikvelo_sync_v1 for delete to authenticated using ((select auth.uid()) = owner);
commit;
