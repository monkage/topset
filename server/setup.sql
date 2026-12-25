-- Topset server. Paste all of this into the Supabase SQL editor and press Run. It is safe to run again.
-- Nobody can read or change a table directly. The app can only call the functions near the bottom, and each one checks who is asking.

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(), name text not null, key_hash bytea not null unique,
  card jsonb not null default '{}', points int not null default 0, month text not null default '', step int not null default 0, streak int not null default 0,
  wins int not null default 0, losses int not null default 0, open_to_fights boolean not null default true, created timestamptz not null default now(), seen timestamptz not null default now());
-- What each score may reach today, and when that was worked out. Added later, so older projects get it too.
alter table public.profiles add column if not exists room jsonb;
create unique index if not exists profiles_name on public.profiles (lower(name));
create table if not exists public.groups (id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, owner uuid not null references public.profiles on delete cascade, created timestamptz not null default now());
create table if not exists public.members (group_id uuid not null references public.groups on delete cascade, profile_id uuid not null references public.profiles on delete cascade, joined timestamptz not null default now(), primary key (group_id, profile_id));
create index if not exists members_profile on public.members (profile_id);
create table if not exists public.fights (id uuid primary key default gen_random_uuid(), a uuid not null references public.profiles on delete cascade, b uuid not null references public.profiles on delete cascade, rounds jsonb not null, a_won boolean not null, a_step int not null, b_step int not null, told boolean not null default false, created timestamptz not null default now());
create index if not exists fights_a on public.fights (a, created desc);
create index if not exists fights_b on public.fights (b, created desc);
create table if not exists public.splits (code text primary key, owner uuid references public.profiles on delete set null, data jsonb not null, uses int not null default 0, created timestamptz not null default now());
-- Backups are locked on the phone before they are sent. The key never leaves the phone, so they cannot be read here.
create table if not exists public.backups (profile_id uuid primary key references public.profiles on delete cascade, data text not null, n int not null default 0, at timestamptz not null default now(), old_data text, old_n int, old_at timestamptz);
-- Feedback. It holds no account and no internet address, and the time is rounded to the hour, so it cannot be traced back to anyone.
create table if not exists public.feedback (id bigint generated always as identity primary key, kind text not null, text text not null, name text not null default '', app text not null default '', phone text not null default '', seen boolean not null default false, at timestamptz not null default date_trunc('hour', now()));
-- Who may read the feedback. Only a person with the Supabase password can add someone here.
create table if not exists public.keepers (profile_id uuid primary key references public.profiles on delete cascade);
-- How many phones use the app: only totals for a day. No row belongs to anyone.
create table if not exists public.counts (day date not null, what text not null, phone text not null default '', app text not null default '', n int not null default 0, primary key (day, what, phone, app));
create table if not exists public.hits (k text not null, day date not null, n int not null default 0, primary key (k, day));

do $$ declare t text; begin
  foreach t in array array['profiles','groups','members','fights','splits','backups','hits','feedback','keepers','counts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;

-- ---------- helpers, not callable from outside
create or replace function public.t_limit(p_k text, p_max int) returns void language plpgsql security definer set search_path = '' as $$
declare v int; begin
  insert into public.hits (k, day, n) values (p_k, current_date, 1) on conflict (k, day) do update set n = public.hits.n + 1 returning n into v;
  if v > p_max then raise exception 'too many tries today'; end if;
end $$;
create or replace function public.t_ip() returns text language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(split_part(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-forwarded-for', ',', 1), ''), 'none') $$;
create or replace function public.t_me(p_key text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; begin
  if p_key is null or length(p_key) < 32 or length(p_key) > 128 then raise exception 'not signed in'; end if;
  select id into v from public.profiles where key_hash = sha256(convert_to(p_key, 'UTF8'));
  if v is null then raise exception 'not signed in'; end if;
  return v;
end $$;
create or replace function public.t_code(p_len int) returns text language plpgsql volatile security definer set search_path = '' as $$
declare a constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; o text := ''; b bytea; begin
  while length(o) < p_len loop b := uuid_send(gen_random_uuid()); for i in 0..5 loop if length(o) < p_len and get_byte(b, i) < 248 then o := o || substr(a, get_byte(b, i) % 31 + 1, 1); end if; end loop; end loop;
  return o;
end $$;
create or replace function public.t_name(p_name text) returns text language plpgsql immutable security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_name, '')); w text; begin
  if v !~ '^[A-Za-z0-9_]{3,15}$' then raise exception 'bad name'; end if;
  w := translate(lower(v), '01345_7', 'oieas t'); w := replace(w, ' ', '');
  if w ~ '(nigg|fagg|retard|rapist|hitler|nazi|cunt|whore|slut|porn|topset|admin|moderator|support)' then raise exception 'bad name'; end if;
  return v;
end $$;
create or replace function public.t_shared(p_a uuid, p_b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select p_a = p_b or exists (select 1 from public.members x join public.members y on y.group_id = x.group_id where x.profile_id = p_a and y.profile_id = p_b) $$;
create or replace function public.t_num(p jsonb, p_k text, p_max numeric) returns numeric language sql immutable security definer set search_path = '' as $$
  select case when jsonb_typeof(p -> p_k) = 'number' then greatest(0, least(p_max, (p ->> p_k)::numeric)) else 0 end $$;
create or replace function public.t_self(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'wins', p.wins, 'losses', p.losses, 'fights', p.open_to_fights, 'step', p.step,
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'code', g.code, 'name', g.name, 'mine', g.owner = p.id, 'size', (select count(*) from public.members c where c.group_id = g.id)) order by m.joined) from public.members m join public.groups g on g.id = m.group_id where m.profile_id = p.id), '[]'::jsonb),
    'backup', (select jsonb_build_object('n', b.n, 'at', b.at) from public.backups b where b.profile_id = p.id))
    || case when exists (select 1 from public.keepers k where k.profile_id = p.id) then (select jsonb_build_object('mail', jsonb_build_object('n', count(*) filter (where not f.seen), 'last', coalesce(max(f.id), 0))) from public.feedback f) else '{}'::jsonb end
  from public.profiles p where p.id = p_id $$;

/* The most points anyone can have by now. The app gives 50 a day at most (10 for training, 20 for hard sets, 20 for bests) and 15 for a full week.
   Fourteen hours ahead covers every time zone. A month that is not going on anywhere right now is worth nothing. */
create or replace function public.t_most(p_month text, p_now timestamptz) returns int language plpgsql immutable security definer set search_path = '' as $$
declare late timestamp := (p_now at time zone 'UTC') + interval '14 hours'; early timestamp := (p_now at time zone 'UTC') - interval '12 hours'; first date; last date; begin
  if p_month is null or p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_month not in (to_char(late, 'YYYY-MM'), to_char(early, 'YYYY-MM')) then return 0; end if;
  first := (p_month || '-01')::date; last := least(late::date, (first + interval '1 month')::date - 1);
  return 50 * (last - first + 1) + 15 * ((date_trunc('week', last::timestamp)::date - date_trunc('week', first::timestamp)::date) / 7 + 1);
end $$;
/* Holds scores to what can really happen. Nothing is refused: a number that jumps too far is held back and catches up over the next days.
   Bringing years of history over is a real jump, so the first week is only held to the highest possible values.
   A first heavy lift is a real jump too, so strength and rank are free until there has been one. */
create or replace function public.t_fair(p_id uuid, p_new jsonb, p_now timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles; had jsonb; best jsonb := '{}'; most jsonb := '{}'; o jsonb := '{}'; k text; i int; v numeric; days int; today date := (p_now at time zone 'UTC')::date; fresh boolean;
  -- name, highest possible, most it can grow in a day
  ks constant text[] := array['workouts','effort','gain','strength','step','streak']; tops constant numeric[] := array[28, 600, 60, 200, 39, 2000]; pace constant numeric[] := array[1, 60, 20, 5, 5, 0.15];
begin
  select * into p from public.profiles where id = p_id;
  had := case when jsonb_typeof(p.card -> 'stats') = 'object' then p.card -> 'stats' else '{}'::jsonb end || jsonb_build_object('step', p.step, 'streak', p.streak);
  -- room holds the day it was worked out, the best of each score so far, and the most each may reach that day.
  fresh := p.room is null or (p.room ->> 'day')::date < today;
  -- One extra day each time, because yesterday's workout may only arrive today.
  days := case when p.room is null then 1 else least(60, greatest(0, today - (p.room ->> 'day')::date)) end + 1;
  for i in 1..6 loop k := ks[i];
    v := greatest(public.t_num(had, k, tops[i]), public.t_num(coalesce(p.room -> 'best', '{}'::jsonb), k, tops[i])); best := best || jsonb_build_object(k, v);
    if not fresh then v := public.t_num(p.room -> 'most', k, tops[i]); elsif k in ('strength', 'step') and public.t_num(best, k, tops[i]) = 0 then v := tops[i]; else v := least(tops[i], v + ceil(pace[i] * days)); end if;
    most := most || jsonb_build_object(k, v);
    v := public.t_num(p_new, k, tops[i]); if p.created < p_now - interval '7 days' then v := least(v, public.t_num(most, k, tops[i])); end if;
    o := o || jsonb_build_object(k, v);
  end loop;
  -- Nobody does more than sixty hard sets in a day.
  o := o || jsonb_build_object('effort', least((o ->> 'effort')::numeric, 60 * (o ->> 'workouts')::numeric));
  for i in 1..6 loop k := ks[i]; best := best || jsonb_build_object(k, greatest(public.t_num(best, k, tops[i]), public.t_num(o, k, tops[i]))); end loop;
  update public.profiles set room = jsonb_build_object('day', case when fresh then today else (p.room ->> 'day')::date end, 'best', best, 'most', most) where id = p_id;
  return o;
end $$;

-- ---------- what the app can call
-- Called once a day so the free project stays awake. It also clears the try counters, which hold internet addresses, after two days.
create or replace function public.ping() returns text language plpgsql security definer set search_path = '' as $$ begin
  delete from public.hits where day < current_date - 1;
  delete from public.feedback where at < now() - interval '1 year';
  -- Empty accounts left behind by server/live.mjs, if a check was cut short.
  delete from public.profiles p where p.name ~ '^check_[0-9a-z]{6,8}$' and p.created < now() - interval '1 day' and coalesce(p.card ->> 'n', '0') = '0';
  return 'ok'; end $$;

create or replace function public.sign_up(p_key text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid; n text := public.t_name(p_name); begin
  if p_key is null or length(p_key) < 32 or length(p_key) > 128 then raise exception 'not signed in'; end if;
  perform public.t_limit('up:' || public.t_ip(), 80);
  if exists (select 1 from public.profiles where lower(name) = lower(n)) then raise exception 'name taken'; end if;
  insert into public.profiles (name, key_hash) values (n, sha256(convert_to(p_key, 'UTF8'))) returning id into v;
  return public.t_self(v);
exception when unique_violation then raise exception 'name taken';
end $$;
create or replace function public.me(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin perform public.t_limit('me:' || public.t_ip(), 3000); return public.t_self(public.t_me(p_key)); end $$;
create or replace function public.rename_me(p_key text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); n text := public.t_name(p_name); begin
  perform public.t_limit('name:' || v, 10);
  if exists (select 1 from public.profiles where lower(name) = lower(n) and id <> v) then raise exception 'name taken'; end if;
  update public.profiles set name = n where id = v; return public.t_self(v);
end $$;
/* Sends the public card and brings back anything new. */
create or replace function public.put_card(p_key text, p_card jsonb, p_points int, p_month text, p_step int, p_streak int, p_fights boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); news jsonb; f jsonb; c jsonb; begin
  perform public.t_limit('card:' || v, 400);
  if jsonb_typeof(p_card) <> 'object' or length(p_card::text) > 40000 then raise exception 'too big'; end if;
  if p_month is null or p_month !~ '^\d{4}-\d{2}$' then raise exception 'bad month'; end if;
  c := case when jsonb_typeof(p_card -> 'stats') = 'object' then p_card -> 'stats' else '{}'::jsonb end;
  f := public.t_fair(v, c || jsonb_build_object('step', coalesce(p_step, 0), 'streak', coalesce(p_streak, 0)), now());
  c := p_card || jsonb_build_object('stats', jsonb_build_object('workouts', f -> 'workouts', 'effort', f -> 'effort', 'gain', f -> 'gain', 'strength', f -> 'strength'), 'streak', f -> 'streak');
  update public.profiles set card = c, points = greatest(0, least(public.t_most(p_month, now()), coalesce(p_points, 0))), month = p_month, step = floor((f ->> 'step')::numeric)::int, streak = floor((f ->> 'streak')::numeric)::int, open_to_fights = coalesce(p_fights, false), seen = now() where id = v;
  with t as (update public.fights f set told = true where f.b = v and not f.told returning f.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', p.name, 'with', t.a, 'rounds', (select jsonb_agg(jsonb_build_object('k', r ->> 'k', 'a', r -> 'b', 'b', r -> 'a')) from jsonb_array_elements(t.rounds) r), 'won', not t.a_won, 'mine', t.b_step, 'theirs', t.a_step, 'at', t.created) order by t.created), '[]'::jsonb) into news from t join public.profiles p on p.id = t.a;
  return public.t_self(v) || jsonb_build_object('news', news);
end $$;
create or replace function public.new_group(p_key text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); n text := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')); g uuid; begin
  if length(n) < 2 or length(n) > 24 then raise exception 'bad name'; end if;
  perform public.t_limit('group:' || v, 10);
  if (select count(*) from public.members where profile_id = v) >= 20 then raise exception 'too many groups'; end if;
  insert into public.groups (code, name, owner) values (public.t_code(6), n, v) returning id into g;
  insert into public.members (group_id, profile_id) values (g, v);
  return public.t_self(v);
end $$;
create or replace function public.join_group(p_key text, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); g uuid; begin
  perform public.t_limit('join:' || v, 40);
  select id into g from public.groups where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  -- Returned, not raised: an error would undo the count above, and codes could be guessed forever.
  if g is null then return jsonb_build_object('error', 'no such code'); end if;
  if (select count(*) from public.members where profile_id = v) >= 20 then raise exception 'too many groups'; end if;
  if (select count(*) from public.members where group_id = g) >= 300 then raise exception 'group is full'; end if;
  insert into public.members (group_id, profile_id) values (g, v) on conflict do nothing;
  return public.t_self(v);
end $$;
/* Leaves a group, or removes someone when it is yours. The next person takes over, and an empty group is deleted. */
create or replace function public.leave_group(p_key text, p_group uuid, p_who uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); w uuid := coalesce(p_who, v); o uuid; begin
  select owner into o from public.groups where id = p_group;
  if w <> v and o is distinct from v then raise exception 'not yours'; end if;
  delete from public.members where group_id = p_group and profile_id = w;
  if o = w then
    select profile_id into o from public.members where group_id = p_group order by joined limit 1;
    if o is null then delete from public.groups where id = p_group; else update public.groups set owner = o where id = p_group; end if;
  end if;
  return public.t_self(v);
end $$;
create or replace function public.board(p_key text, p_group uuid, p_month text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  if not exists (select 1 from public.members where group_id = p_group and profile_id = v) then raise exception 'not in group'; end if;
  return (select coalesce(jsonb_agg(q.j order by q.pts desc, q.step desc, q.name), '[]'::jsonb) from (
    select p.name, p.step, case when p.month = p_month then p.points else 0 end as pts, jsonb_build_object('id', p.id, 'name', p.name, 'step', p.step, 'streak', p.streak, 'wins', p.wins, 'losses', p.losses, 'points', case when p.month = p_month then p.points else 0 end, 'me', p.id = v, 'fights', p.open_to_fights, 'seen', p.seen) as j
    from public.members m join public.profiles p on p.id = m.profile_id where m.group_id = p_group) q);
end $$;
create or replace function public.profile_of(p_key text, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  if not public.t_shared(v, p_id) then raise exception 'not in group'; end if;
  return (select jsonb_build_object('id', p.id, 'name', p.name, 'step', p.step, 'streak', p.streak, 'wins', p.wins, 'losses', p.losses, 'fights', p.open_to_fights, 'card', p.card, 'since', p.created, 'seen', p.seen, 'me', p.id = v,
    'won', (select count(*) from public.fights f where (f.a = v and f.b = p.id and f.a_won) or (f.b = v and f.a = p.id and not f.a_won)), 'lost', (select count(*) from public.fights f where (f.a = v and f.b = p.id and not f.a_won) or (f.b = v and f.a = p.id and f.a_won)),
    'today', exists (select 1 from public.fights f where f.a = v and f.b = p.id and f.created > now() - interval '20 hours')) from public.profiles p where p.id = p_id);
end $$;
/* The last four weeks of both people, one round for each thing. The closest round goes last. */
create or replace function public.fight(p_key text, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); x public.profiles; y public.profiles; r jsonb := '[]'; k text; m numeric; s numeric; p numeric; q numeric; w int := 0; l int := 0; d numeric := 0; won boolean; f uuid; begin
  if v = p_id then raise exception 'not yourself'; end if;
  if not public.t_shared(v, p_id) then raise exception 'not in group'; end if;
  select * into x from public.profiles where id = v; select * into y from public.profiles where id = p_id;
  if not y.open_to_fights then raise exception 'not fighting'; end if;
  if exists (select 1 from public.fights g where g.a = v and g.b = p_id and g.created > now() - interval '20 hours') then raise exception 'already fought today'; end if;
  perform public.t_limit('fight:' || v, 60);
  foreach k in array array['workouts','effort','gain','strength'] loop
    m := case k when 'workouts' then 28 when 'effort' then 600 when 'gain' then 60 else 200 end;
    p := public.t_num(x.card -> 'stats', k, m); q := public.t_num(y.card -> 'stats', k, m);
    s := (p - q) / greatest(1, p, q); d := d + s; if p > q then w := w + 1; elsif q > p then l := l + 1; end if;
    r := r || jsonb_build_array(jsonb_build_object('k', k, 'a', p, 'b', q, 'gap', abs(s)));
  end loop;
  won := case when w <> l then w > l when d <> 0 then d > 0 else x.step >= y.step end;
  select jsonb_agg(e - 'gap' order by (e ->> 'gap')::numeric desc) into r from jsonb_array_elements(r) e;
  insert into public.fights (a, b, rounds, a_won, a_step, b_step) values (v, p_id, r, won, x.step, y.step) returning id into f;
  update public.profiles set wins = wins + (id = case when won then v else p_id end)::int, losses = losses + (id = case when won then p_id else v end)::int where id in (v, p_id);
  return jsonb_build_object('id', f, 'name', y.name, 'with', y.id, 'rounds', r, 'won', won, 'mine', x.step, 'theirs', y.step, 'at', now());
end $$;
create or replace function public.past_fights(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  return (select coalesce(jsonb_agg(q.j order by q.created desc), '[]'::jsonb) from (select f.created, jsonb_build_object('id', f.id, 'name', p.name, 'with', p.id, 'won', (f.a = v) = f.a_won, 'mine', case when f.a = v then f.a_step else f.b_step end, 'theirs', case when f.a = v then f.b_step else f.a_step end, 'at', f.created,
    'rounds', case when f.a = v then f.rounds else (select jsonb_agg(jsonb_build_object('k', r ->> 'k', 'a', r -> 'b', 'b', r -> 'a')) from jsonb_array_elements(f.rounds) r) end) as j
    from public.fights f join public.profiles p on p.id = case when f.a = v then f.b else f.a end where f.a = v or f.b = v order by f.created desc limit 30) q);
end $$;
create or replace function public.share_split(p_key text, p_data jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); c text; begin
  perform public.t_limit('split:' || v, 30);
  if jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 30000 then raise exception 'too big'; end if;
  select code into c from public.splits where owner = v and data = p_data limit 1; if c is not null then return c; end if;
  c := public.t_code(7); insert into public.splits (code, owner, data) values (c, v, p_data); return c;
end $$;
create or replace function public.read_split(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare d jsonb; begin
  perform public.t_limit('read:' || public.t_ip(), 600);
  update public.splits s set uses = uses + 1 where s.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) returning jsonb_build_object('data', s.data, 'by', (select name from public.profiles where id = s.owner), 'uses', s.uses) into d;
  return coalesce(d, jsonb_build_object('error', 'no such code'));
end $$;
create or replace function public.put_backup(p_key text, p_data text, p_n int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  perform public.t_limit('backup:' || v, 60);
  if p_data is null or length(p_data) < 20 or length(p_data) > 3000000 then raise exception 'too big'; end if;
  insert into public.backups (profile_id, data, n) values (v, p_data, greatest(0, p_n)) on conflict (profile_id) do update
    -- The copy before this one is kept for at least a day, and never swapped for a smaller one.
    set old_data = case when public.backups.old_at is null or public.backups.old_at < now() - interval '1 day' or excluded.n < public.backups.n then public.backups.data else public.backups.old_data end,
        old_n = case when public.backups.old_at is null or public.backups.old_at < now() - interval '1 day' or excluded.n < public.backups.n then public.backups.n else public.backups.old_n end,
        old_at = case when public.backups.old_at is null or public.backups.old_at < now() - interval '1 day' or excluded.n < public.backups.n then public.backups.at else public.backups.old_at end,
        data = excluded.data, n = excluded.n, at = now();
  return public.t_self(v);
end $$;
create or replace function public.get_backup(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  perform public.t_limit('get:' || v, 60);
  return (select jsonb_build_object('data', data, 'n', n, 'at', at, 'old_data', old_data, 'old_n', old_n, 'old_at', old_at) from public.backups where profile_id = v);
end $$;
/* Fights that others started and this person has not seen in the app yet. Looking does not mark them as seen. For the phone to check now and then. */
create or replace function public.waiting(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin
  perform public.t_limit('wait:' || v, 60);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'won', not t.a_won) order by t.created), '[]'::jsonb) from (select f.id, p.name, f.a_won, f.created from public.fights f join public.profiles p on p.id = f.a where f.b = v and not f.told order by f.created desc limit 20) t);
end $$;
create or replace function public.delete_me(p_key text) returns text language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); g uuid; begin
  for g in select id from public.groups where owner = v loop perform public.leave_group(p_key, g, null); end loop;
  delete from public.splits where owner = v; delete from public.profiles where id = v; return 'ok';
end $$;

/* Anyone can send feedback, without an account. Nothing about who sent it is kept. */
create or replace function public.t_plain(p text, p_max int) returns text language sql immutable security definer set search_path = '' as $$
  select left(btrim(regexp_replace(coalesce(p, ''), '[\x01-\x09\x0B-\x1F\x7F]', '', 'g'), E' \n'), p_max) $$;
create or replace function public.send_feedback(p_kind text, p_text text, p_name text default '', p_app text default '', p_phone text default '') returns text language plpgsql security definer set search_path = '' as $$
declare v text := public.t_plain(p_text, 2000); begin
  if length(v) < 3 then raise exception 'too short'; end if;
  perform public.t_limit('say:' || public.t_ip(), 20); perform public.t_limit('say:all', 1000);
  insert into public.feedback (kind, text, name, app, phone) values (case when p_kind in ('broken', 'idea', 'good') then p_kind else 'other' end, v, public.t_plain(p_name, 40), public.t_plain(p_app, 40), public.t_plain(p_phone, 60));
  return 'ok';
end $$;
create or replace function public.t_keeper(p_key text) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := public.t_me(p_key); begin if not exists (select 1 from public.keepers where profile_id = v) then raise exception 'not yours'; end if; end $$;
/* The newest feedback, for whoever is in keepers. Reading it marks it as seen. */
create or replace function public.read_feedback(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; begin
  perform public.t_keeper(p_key);
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'text', f.text, 'name', f.name, 'app', f.app, 'phone', f.phone, 'fresh', not f.seen, 'at', f.at) order by f.id desc), '[]'::jsonb) into r from (select * from public.feedback order by id desc limit 300) f;
  update public.feedback set seen = true where not seen;
  return r;
end $$;
create or replace function public.drop_feedback(p_key text, p_id bigint) returns text language plpgsql security definer set search_path = '' as $$
begin perform public.t_keeper(p_key); delete from public.feedback where id = p_id; return 'ok'; end $$;

/* One phone opened the app today. It says so once a day, and nothing about who it is. p_back is how many days ago it first did, when it comes back in the week after. */
create or replace function public.t_add(p_day date, p_what text, p_phone text, p_app text) returns void language sql security definer set search_path = '' as $$
  insert into public.counts as c (day, what, phone, app, n) values (p_day, p_what, p_phone, p_app, 1) on conflict (day, what, phone, app) do update set n = c.n + 1 $$;
create or replace function public.count_me(p_new boolean, p_week boolean, p_back int default null, p_phone text default '', p_app text default '') returns text language plpgsql security definer set search_path = '' as $$
declare d date := current_date; f text := case when p_phone in ('android', 'iphone') then p_phone else 'other' end; a text := case when p_app ~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$' then p_app else '' end; begin
  perform public.t_limit('one:' || public.t_ip(), 200); perform public.t_limit('one:all', 100000);
  perform public.t_add(d, 'day', f, '');
  if p_new then perform public.t_add(d, 'new', f, ''); end if;
  if p_week then perform public.t_add(date_trunc('week', d)::date, 'week', f, a); end if;
  if p_back between 7 and 13 then perform public.t_add(d - p_back, 'back', '', ''); end if;
  return 'ok';
end $$;
/* The totals, for whoever is in keepers. */
create or replace function public.read_counts(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare d date := current_date; w date := date_trunc('week', current_date)::date; begin
  perform public.t_keeper(p_key);
  return jsonb_build_object(
    'new', (select coalesce(sum(n), 0) from public.counts where what = 'new'),
    'today', (select coalesce(sum(n), 0) from public.counts where what = 'day' and day = d),
    'week', (select coalesce(sum(n), 0) from public.counts where what = 'week' and day = w),
    'before', (select coalesce(sum(n), 0) from public.counts where what = 'week' and day = w - 7),
    'tried', (select coalesce(sum(n), 0) from public.counts where what = 'new' and day <= d - 7),
    'back', (select coalesce(sum(n), 0) from public.counts where what = 'back' and day <= d - 7),
    'android', (select coalesce(sum(n), 0) from public.counts where what = 'week' and day = w and phone = 'android'),
    'iphone', (select coalesce(sum(n), 0) from public.counts where what = 'week' and day = w and phone = 'iphone'),
    'friends', (select count(*) from public.profiles),
    'days', (select jsonb_agg(jsonb_build_object('t', (extract(epoch from g.x) * 1000)::bigint, 'open', coalesce(q.o, 0), 'new', coalesce(q.m, 0)) order by g.x) from generate_series((d - 29)::timestamp, d::timestamp, interval '1 day') g(x)
      left join (select day, sum(n) filter (where what = 'day') as o, sum(n) filter (where what = 'new') as m from public.counts group by day) q on q.day = g.x::date),
    'apps', (select coalesce(jsonb_agg(jsonb_build_object('v', app, 'n', s) order by s desc), '[]'::jsonb) from (select app, sum(n) as s from public.counts where what = 'week' and day = w and app <> '' group by app order by s desc limit 6) v));
end $$;

grant usage on schema public to anon;
do $$ declare f record; open_ones constant text[] := array['ping','sign_up','me','rename_me','put_card','new_group','join_group','leave_group','board','profile_of','fight','past_fights','share_split','read_split','put_backup','get_backup','waiting','delete_me','send_feedback','read_feedback','drop_feedback','count_me','read_counts']; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like 't\_%' or p.proname = any (open_ones)) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname = any (open_ones) then execute format('grant execute on function %s to anon', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
select 'Topset is ready' as result;
