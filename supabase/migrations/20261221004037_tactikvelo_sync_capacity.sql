-- Aumentar capacidad de una copia privada conservando su formato y RLS.
begin;
alter table public.tactikvelo_sync_v1
  drop constraint tactikvelo_sync_v1_snapshot_check,
  add constraint tactikvelo_sync_v1_snapshot_check check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot->>'format' is not distinct from 'tactikvelo-backup'
    and snapshot->>'version' is not distinct from '1'
    and octet_length(snapshot::text) <= 67108864
  );
commit;
