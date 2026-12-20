-- Test in a disposable Supabase environment. All fixtures are rolled back.
begin;
insert into auth.users(id,email) values
 ('d8213fb7-7c2d-4c0f-beb7-20159b7e0001','tv-sync-a@example.test'),
 ('d8213fb7-7c2d-4c0f-beb7-20159b7e0002','tv-sync-b@example.test');
set local role authenticated;
select set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0001',true);
insert into public.tactikvelo_sync_v1(owner,revision,snapshot)
values ('d8213fb7-7c2d-4c0f-beb7-20159b7e0001',1,'{"format":"tactikvelo-backup","version":1,"routes":[],"strategies":[],"plans":[],"reports":[],"calibration":[]}');
do $$
begin
 if (select count(*) from public.tactikvelo_sync_v1) <> 1 then raise exception 'Owner cannot see own row'; end if;
 update public.tactikvelo_sync_v1 set revision=2 where revision=1;
 if not found then raise exception 'Owner cannot update own row'; end if;
 begin
  update public.tactikvelo_sync_v1 set owner='d8213fb7-7c2d-4c0f-beb7-20159b7e0002';
  raise exception 'Owner reassignment unexpectedly allowed';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0002',true);
do $$
begin
 if (select count(*) from public.tactikvelo_sync_v1) <> 0 then raise exception 'Cross-account read'; end if;
 update public.tactikvelo_sync_v1 set revision=3;
 if found then raise exception 'Cross-account update'; end if;
 delete from public.tactikvelo_sync_v1;
 if found then raise exception 'Cross-account deletion'; end if;
 begin
  insert into public.tactikvelo_sync_v1(owner,revision,snapshot)
  values ('d8213fb7-7c2d-4c0f-beb7-20159b7e0001',1,'{"format":"tactikvelo-backup","version":1}');
  raise exception 'Cross-account insert';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
set local role anon;
do $$
begin
 begin
  perform count(*) from public.tactikvelo_sync_v1;
  raise exception 'Anonymous read';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','d8213fb7-7c2d-4c0f-beb7-20159b7e0001',true);
delete from public.tactikvelo_sync_v1;
do $$ begin
 if (select count(*) from public.tactikvelo_sync_v1)<>0 then raise exception 'Owner deletion failed'; end if;
end $$;
rollback;
