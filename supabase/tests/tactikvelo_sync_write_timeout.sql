-- Disposable test fixtures; every change is rolled back.
begin;
insert into auth.users(id,email) values ('d8213fb7-7c2d-4c0f-beb7-20159b7e0001','tv-sync-a@example.test'), ('d8213fb7-7c2d-4c0f-beb7-20159b7e0002','tv-sync-b@example.test'), ('d8213fb7-7c2d-4c0f-beb7-20159b7e0003','tv-sync-c@example.test');
insert into public.tactikvelo_beta_members(owner) values ('d8213fb7-7c2d-4c0f-beb7-20159b7e0001'),('d8213fb7-7c2d-4c0f-beb7-20159b7e0002');
set local role authenticated;
select set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0001',true);
do $$
declare v record; nextv record; payload jsonb; started timestamptz;
begin
  payload := jsonb_build_object('format','tactikvelo-backup','version',1,'routes',jsonb_build_array(jsonb_build_object('id','synthetic','pts',(select jsonb_agg(jsonb_build_array(41+i*0.0000001,1+i*0.0000001,100+i%30)) from generate_series(1,270000) i))));
  started:=clock_timestamp();
  select * into v from public.tactikvelo_sync_write_v2(null,null,payload);
  if v.revision is distinct from 1 then raise exception 'insert failed'; end if;
  if (select snapshot from public.tactikvelo_sync_v1) is distinct from payload then raise exception 'data mismatch'; end if;
  if exists(select 1 from public.tactikvelo_sync_write_v2(null,null,payload)) then raise exception 'duplicate insert'; end if;
  select * into nextv from public.tactikvelo_sync_write_v2(v.revision,v.generation,payload);
  if nextv.revision is distinct from 2 or nextv.generation is distinct from v.generation then raise exception 'update failed'; end if;
  if exists(select 1 from public.tactikvelo_sync_write_v2(v.revision,v.generation,payload)) then raise exception 'stale revision accepted'; end if;
  perform set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0002',true);
  if exists(select 1 from public.tactikvelo_sync_write_v2(nextv.revision,nextv.generation,payload)) then raise exception 'cross-account update'; end if;
  perform set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0003',true);
  begin
    perform public.tactikvelo_sync_write_v2(null,null,payload);
    raise exception 'nonmember write allowed';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0001',true);
  perform set_config('tv_test.bytes',octet_length(payload::text)::text,true);
  perform set_config('tv_test.elapsed',extract(epoch from clock_timestamp()-started)::text,true);
end $$;
reset role;
select current_setting('tv_test.bytes') as bytes, current_setting('tv_test.elapsed') as seconds, 'passed' as status;
rollback;