create table public.tactikvelo_rider_v1 (
 owner uuid primary key references auth.users(id) on delete cascade,
 revision uuid not null,
 garage jsonb not null check (jsonb_typeof(garage) = 'object' and octet_length(garage::text) <= 100000)
);
alter table public.tactikvelo_rider_v1 enable row level security;
revoke all on public.tactikvelo_rider_v1 from public, anon, authenticated;
grant select,insert,update,delete on public.tactikvelo_rider_v1 to authenticated;
create policy rider_read on public.tactikvelo_rider_v1 for select to authenticated using ((select auth.uid())=owner);
create policy rider_insert on public.tactikvelo_rider_v1 for insert to authenticated with check ((select auth.uid())=owner);
create policy rider_update on public.tactikvelo_rider_v1 for update to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create policy rider_delete on public.tactikvelo_rider_v1 for delete to authenticated using ((select auth.uid())=owner);