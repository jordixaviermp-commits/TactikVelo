-- TactikVelo: los totales no tienen identificadores de visitante ni texto libre.
-- El permiso se provisiona por separado en la BD, nunca en el navegador.
create schema tactikvelo_usage;
revoke all on schema tactikvelo_usage from public, anon, authenticated;
grant usage on schema tactikvelo_usage to anon, authenticated;

create table tactikvelo_usage.settings (
  singleton boolean primary key default true check (singleton),
  started timestamptz not null default now(),
  owner_email text check (owner_email = lower(btrim(owner_email)) and length(owner_email)>3)
);
insert into tactikvelo_usage.settings default values;
create table tactikvelo_usage.daily (
  day date not null,
  channel text not null,
  metric text not null,
  total bigint not null check (total > 0),
  primary key(day,channel,metric),
  check (
    (channel in ('directo','garmin','anterior') and metric in
      ('visita','vuelta','demo','ruta','estrategia','error_envio'))
    or (channel='servicio' and metric in ('vinculo','envio','recibido'))
  )
);
alter table tactikvelo_usage.settings enable row level security;
alter table tactikvelo_usage.daily enable row level security;
revoke all on all tables in schema tactikvelo_usage from public, anon, authenticated;

create function tactikvelo_usage.add_one(src text, event_name text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  today constant date := (statement_timestamp() at time zone 'Europe/Madrid')::date;
  n bigint;
begin
  insert into tactikvelo_usage.daily as d(day,channel,metric,total)
  values(today,src,event_name,1)
  on conflict (day,channel,metric) do update set total=d.total+1
  returning total into n;
  -- Purgar al estrenar cada contador, sin cron ni historial por usuario.
  if n=1 then delete from tactikvelo_usage.daily where day<today-29; end if;
end $$;
revoke all on function tactikvelo_usage.add_one(text,text) from public, anon, authenticated;

-- Solo contadores voluntarios. La cabecera de origen evita mezclas accidentales
-- con demos y entornos de prueba, no autentica al visitante.
create function tactikvelo_usage.web_event(p_channel text, p_metric text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  origin text := current_setting('request.headers',true)::jsonb->>'origin';
begin
  if origin is null or origin not in ('https://tactikvelo.pages.dev','https://jordixaviermp-commits.github.io')
     or p_channel is null or p_channel not in ('directo','garmin','anterior')
     or p_metric is null or p_metric not in ('visita','vuelta','demo','ruta','estrategia','error_envio')
  then raise invalid_parameter_value; end if;
  perform tactikvelo_usage.add_one(p_channel,p_metric);
end $$;
revoke all on function tactikvelo_usage.web_event(text,text) from public, anon, authenticated;
grant execute on function tactikvelo_usage.web_event(text,text) to anon;

create function public.tactikvelo_usage_event_v1(p_channel text, p_metric text)
returns void language sql security invoker set search_path = '' as $$
  select tactikvelo_usage.web_event(p_channel,p_metric);
$$;
revoke all on function public.tactikvelo_usage_event_v1(text,text) from public, anon, authenticated;
grant execute on function public.tactikvelo_usage_event_v1(text,text) to anon;

-- Cada alta de vínculo, envío o primera confirmación modifica una única fila.
-- Repetir una lectura, la misma confirmación o un intento rechazado nunca suma.
create function tactikvelo_usage.observe_delivery()
returns trigger language plpgsql security definer set search_path = '' set lock_timeout = '250ms' as $$
begin
  if tg_op='INSERT' then
    perform tactikvelo_usage.add_one('servicio','vinculo');
  elsif new.revision is distinct from old.revision and new.tv is not null then
    perform tactikvelo_usage.add_one('servicio','envio');
  elsif new.saved_at is not null and old.saved_at is null then
    perform tactikvelo_usage.add_one('servicio','recibido');
  end if;
  return new;
exception when others then
  -- Una incidencia al contabilizar no debe impedir el uso del Edge.
  raise warning 'No se pudo actualizar el contador de entregas de TactikVelo (%)',sqlstate;
  return new;
end $$;
revoke all on function tactikvelo_usage.observe_delivery() from public, anon, authenticated;
create trigger usage_delivery after insert or update of revision,saved_at
  on tactikvelo_edge.delivery for each row execute function tactikvelo_usage.observe_delivery();

-- ACL no expuesta. Verificar la identidad actual en Auth en cada lectura.
create function tactikvelo_usage.summary(p_check boolean)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today constant date := (statement_timestamp() at time zone 'Europe/Madrid')::date;
  since timestamptz;
  report jsonb;
begin
  select s.started into since from tactikvelo_usage.settings s
    join auth.users u on u.id=auth.uid() and lower(u.email)=s.owner_email
    where u.email_confirmed_at is not null and u.deleted_at is null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=now());
  if not found then
    if p_check is true then return 'false'::jsonb; end if;
    raise insufficient_privilege;
  end if;
  if p_check is true then return 'true'::jsonb; end if;
  with verified as (
    select email_confirmed_at as ts from auth.users
    where email_confirmed_at is not null and deleted_at is null and not coalesce(is_anonymous,false)
  ), activity as (
    select day,channel,metric,total from tactikvelo_usage.daily
     where day between today-29 and today
    union all
    select (ts at time zone 'Europe/Madrid')::date,'servicio','alta',count(*)
      from verified where ts>=since and (ts at time zone 'Europe/Madrid')::date between today-29 and today
      group by 1
  )
  select jsonb_build_object(
    'today', today, 'since', (since at time zone 'Europe/Madrid')::date,
    'accounts', (select count(*) from verified),
    'linked', count(*),
    'pending', count(*) filter(where tv is not null and saved_at is null),
    'saved', count(*) filter(where saved_at is not null),
    'rows', coalesce((select jsonb_agg(to_jsonb(a) order by a.day,a.channel,a.metric) from activity a),'[]'::jsonb)
  ) into report from tactikvelo_edge.delivery;
  return report;
end $$;
revoke all on function tactikvelo_usage.summary(boolean) from public, anon, authenticated;
grant execute on function tactikvelo_usage.summary(boolean) to authenticated;
create function public.tactikvelo_usage_report_v1(p_check boolean)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select tactikvelo_usage.summary(p_check);
$$;
revoke all on function public.tactikvelo_usage_report_v1(boolean) from public, anon, authenticated;
grant execute on function public.tactikvelo_usage_report_v1(boolean) to authenticated;
