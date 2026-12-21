-- Scoped timeout for the private snapshot write only; preserves existing RLS.
create or replace function public.tactikvelo_sync_write_v2(
  expected_revision integer, expected_generation uuid, new_snapshot jsonb
) returns table(revision integer, generation uuid)
language plpgsql security invoker
set search_path = ''
set statement_timeout = '60s'
as $$
declare account uuid := auth.uid();
begin
  if account is null or not exists(select 1 from public.tactikvelo_beta_members m where m.owner = account) then
    raise exception 'Not authorized for private sync' using errcode = '42501';
  end if;
  if expected_revision is null and expected_generation is null then
    return query insert into public.tactikvelo_sync_v1 as t(owner,revision,snapshot)
      values(account,1,new_snapshot)
      on conflict (owner) do nothing
      returning t.revision,t.generation;
  elsif expected_revision >= 1 and expected_revision < 2147483647 and expected_generation is not null then
    return query update public.tactikvelo_sync_v1 as t
      set revision = t.revision+1, snapshot = new_snapshot, updated_at = now()
      where t.owner = account and t.revision = expected_revision and t.generation = expected_generation
      returning t.revision,t.generation;
  else
    raise exception 'Invalid expected version' using errcode = '22023';
  end if;
end;
$$;
revoke all on function public.tactikvelo_sync_write_v2(integer,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.tactikvelo_sync_write_v2(integer,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
