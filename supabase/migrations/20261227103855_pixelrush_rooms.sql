-- PixelRush v1. Run once in the selected Supabase project's SQL editor.
create table public.pixelrush_rooms (
  room_hash bytea primary key check (octet_length(room_hash) = 32),
  game smallint not null check (game between 21 and 28),
  created_at timestamptz not null default now(),
  revision integer not null default 1,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 16384)
);
create index pixelrush_rooms_expiry on public.pixelrush_rooms(created_at);
alter table public.pixelrush_rooms enable row level security;
revoke all on table public.pixelrush_rooms from public, anon, authenticated;

-- Only the RPC sets these transaction-local values. Direct Data API calls
-- cannot set them, including requests with spoofed headers or query params.
grant select, insert, update, delete on public.pixelrush_rooms to anon;
create policy pixelrush_private_session on public.pixelrush_rooms for all to anon
  using (
    room_hash = (select decode(nullif(current_setting('pixelrush.scope',true),''),'hex'))
    or (select current_setting('pixelrush.maintenance',true)) = 'on'
  )
  with check (room_hash = (select decode(nullif(current_setting('pixelrush.scope',true),''),'hex')));

-- No room listing. A server-only room capability identifies exactly
-- one session. The short invitation code is never a valid database capability.
create function public.pixelrush_room_v1(
  p_key text, p_game integer, p_revision integer default null, p_snapshot jsonb default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  k bytea;
  cutoff timestamptz := now() - interval '20 minutes';
  result jsonb;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_game is null or p_game not between 21 and 28 then
    raise exception 'Invalid PixelRush room' using errcode='22023';
  end if;
  k := sha256(decode(p_key, 'hex'));
  perform set_config('pixelrush.scope', encode(k,'hex'), true);
  if p_revision is null then
    select jsonb_build_object('revision', r.revision, 'snapshot', r.snapshot)
      into result from public.pixelrush_rooms r
      where r.room_hash = k and r.game = p_game and r.created_at > cutoff;
    return coalesce(result, '{"missing":true}'::jsonb);
  end if;
  if p_snapshot is not null and (
     octet_length(p_snapshot::text) > 16384
     or jsonb_typeof(p_snapshot) <> 'object'
     or jsonb_typeof(p_snapshot->'room') is distinct from 'object'
     or jsonb_typeof(p_snapshot->'drivers') is distinct from 'array'
     or jsonb_array_length(p_snapshot->'drivers') > 8
  ) then
    raise exception 'Invalid PixelRush state' using errcode='22023';
  end if;
  if p_revision = 0 and p_snapshot is not null then
    -- Bound storage even when many anonymous clients create rooms.
    perform pg_advisory_xact_lock(164621, 21);
    perform set_config('pixelrush.maintenance','on',true);
    delete from public.pixelrush_rooms where created_at <= cutoff;
    if (select count(*) from public.pixelrush_rooms) >= 2000 then
      raise exception 'Room capacity reached' using errcode='P0001';
    end if;
    perform set_config('pixelrush.maintenance','off',true);
    insert into public.pixelrush_rooms(room_hash, game, snapshot)
      values(k, p_game, p_snapshot) on conflict do nothing;
  elsif p_revision > 0 and p_snapshot is not null then
    update public.pixelrush_rooms set snapshot = p_snapshot, revision = revision + 1
      where room_hash = k and game = p_game and revision = p_revision and created_at > cutoff;
  elsif p_revision > 0 then
    delete from public.pixelrush_rooms where room_hash = k and game = p_game and revision = p_revision;
  else
    raise exception 'Invalid PixelRush revision' using errcode='22023';
  end if;
  return jsonb_build_object('saved', found);
end;
$$;
revoke all on function public.pixelrush_room_v1(text,integer,integer,jsonb) from public, anon, authenticated;
grant execute on function public.pixelrush_room_v1(text,integer,integer,jsonb) to anon;
notify pgrst, 'reload schema';
