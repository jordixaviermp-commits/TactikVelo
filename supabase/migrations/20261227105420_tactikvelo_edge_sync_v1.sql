-- Despliegue único en una transacción. Solo un destino y la última entrega por cuenta.
-- No hace falta exponer el esquema ni conceder acceso directo a la tabla.
create schema tactikvelo_edge;
revoke all on schema tactikvelo_edge from public, anon, authenticated;
grant usage on schema tactikvelo_edge to anon, authenticated;

create table tactikvelo_edge.delivery (
  owner uuid primary key references auth.users(id) on delete cascade,
  token_hash bytea unique not null,
  revision uuid not null default gen_random_uuid(),
  tv text,
  td text,
  saved_at timestamptz,
  check ((tv is null) = (td is null)),
  check (tv is not null or saved_at is null)
);
alter table tactikvelo_edge.delivery enable row level security;
revoke all on tactikvelo_edge.delivery from public, anon, authenticated;
create policy owner_only on tactikvelo_edge.delivery to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);

-- Suma de control del formato TV1/TD. La autorización se comprueba por separado.
create function tactikvelo_edge.valid_code(code text) returns boolean
language plpgsql immutable strict set search_path = '' as $$
declare
  n integer := 0;
  chars constant text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
begin
  for i in 1..length(code)-3 loop
    n := (31*n + ascii(substr(code,i,1))) % 46656;
  end loop;
  return right(code,3) = substr(chars,1+n/1296,1) || substr(chars,1+n/36%36,1) || substr(chars,1+n%36,1);
end $$;
revoke all on function tactikvelo_edge.valid_code(text) from public, anon, authenticated;

-- Ni el ID de usuario ni la revisión se aceptan como credenciales.
create function tactikvelo_edge.web(p_action text, p_expected uuid, p_token text, p_tv text, p_td text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid constant uuid := auth.uid();
  d tactikvelo_edge.delivery%rowtype;
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise insufficient_privilege;
  end if;
  if p_action = 'link' then
    if p_expected is not null or p_token is null or p_token !~ '^[a-f0-9]{32}$' then
      raise invalid_parameter_value;
    end if;
    insert into tactikvelo_edge.delivery(owner,token_hash)
      values(uid,sha256(convert_to(p_token,'UTF8'))) on conflict do nothing returning * into d;
    if not found then return '{"state":"conflict"}'; end if;
  elsif p_action = 'send' then
    if p_tv is null or p_td is null or octet_length(p_tv) not between 44 and 967
      or octet_length(p_td) not between 18 and 837 then raise invalid_parameter_value; end if;
    if p_tv !~ '^TV1[CS][0-9A-Z]{10}0[0-9A-Z]+$' or (length(p_tv)-18)%13 <> 0
      or p_td !~ '^TD[12][0-9A-Z]{3}[0-8]{2}[DL][012][0-9A-Z]+$'
      or right(p_tv,3) <> substr(p_td,4,3)
      or not tactikvelo_edge.valid_code(p_tv) or not tactikvelo_edge.valid_code(p_td)
      then raise invalid_parameter_value; end if;
    update tactikvelo_edge.delivery set tv=p_tv, td=p_td, revision=gen_random_uuid(), saved_at=null
      where owner=uid and revision=p_expected returning * into d;
    if not found then return '{"state":"conflict"}'; end if;
  elsif p_action = 'unlink' then
    delete from tactikvelo_edge.delivery where owner=uid and revision=p_expected;
    if not found then return '{"state":"conflict"}'; end if;
  elsif p_action = 'status' then
    select * into d from tactikvelo_edge.delivery where owner=uid;
  else
    raise invalid_parameter_value;
  end if;
  return jsonb_build_object(
    'state',case when d.owner is null then 'unlinked' when d.tv is null then 'linked'
                 when d.saved_at is null then 'pending' else 'saved' end,
    'version',d.revision,
    'fingerprint',encode(sha256(convert_to(d.tv || '.' || d.td,'UTF8')),'hex'));
end $$;
revoke all on function tactikvelo_edge.web(text,uuid,text,text,text) from public, anon, authenticated;
grant execute on function tactikvelo_edge.web(text,uuid,text,text,text) to authenticated;

-- El Edge solo recibe el par solicitado con su secreto aleatorio. No tiene sesión de usuario.
create function tactikvelo_edge.pull(p_token text, p_ack text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  h bytea;
  d tactikvelo_edge.delivery%rowtype;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{32}$' or p_ack is null then return '{"state":"revoked"}'; end if;
  h := sha256(convert_to(p_token,'UTF8'));
  select * into d from tactikvelo_edge.delivery where token_hash=h;
  if not found then return '{"state":"revoked"}'; end if;
  if p_ack <> '' then
    if d.tv is null or d.revision::text <> p_ack then return '{"state":"stale"}'; end if;
    if d.saved_at is null then
      update tactikvelo_edge.delivery set saved_at=coalesce(saved_at,now())
        where token_hash=h and revision=d.revision;
      if not found then return '{"state":"stale"}'; end if;
    end if;
    return '{"state":"ok"}';
  end if;
  if d.tv is null then return '{"state":"empty"}'; end if;
  return jsonb_build_object('state','plan','rev',d.revision,'tv',d.tv,'td',d.td);
end $$;
revoke all on function tactikvelo_edge.pull(text,text) from public, anon, authenticated;
grant execute on function tactikvelo_edge.pull(text,text) to anon;

create function public.tactikvelo_edge_web_v1(p_action text, p_expected uuid, p_token text, p_tv text, p_td text)
returns jsonb language sql security invoker set search_path = '' as $$
  select tactikvelo_edge.web(p_action,p_expected,p_token,p_tv,p_td);
$$;
revoke all on function public.tactikvelo_edge_web_v1(text,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.tactikvelo_edge_web_v1(text,uuid,text,text,text) to authenticated;

create function public.tactikvelo_edge_pull_v1(p_token text, p_ack text)
returns jsonb language sql security invoker set search_path = '' as $$
  select tactikvelo_edge.pull(p_token,p_ack);
$$;
revoke all on function public.tactikvelo_edge_pull_v1(text,text) from public, anon, authenticated;
grant execute on function public.tactikvelo_edge_pull_v1(text,text) to anon;
notify pgrst,'reload schema';
