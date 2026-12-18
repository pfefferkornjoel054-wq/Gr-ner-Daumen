-- Gartenhelfer: Update 2 (KI-Limit pro Tag und Konto löschen)
-- In Supabase: SQL Editor -> New query -> alles einfügen -> Run. Einmal ausführen reicht.

-- 1) Zähler für KI-Anfragen pro Tag
create table if not exists public.ai_usage (
  who text not null,            -- 'u:<Nutzer-ID>' oder 'ip:<IP-Adresse>' bei Gästen
  day date not null default current_date,
  n integer not null default 0,
  primary key (who, day)
);
alter table public.ai_usage enable row level security;
-- Keine Policy: niemand darf die Tabelle direkt lesen oder schreiben, nur die Funktion unten.

-- Zählt eine KI-Anfrage und sagt, ob sie erlaubt ist.
-- Angemeldete Nutzer: Limit pro Konto. Gäste: kleineres Limit pro IP-Adresse.
create or replace function public.use_ai_quota(p_ip text default '')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  k text;
  lim integer;
  cnt integer;
begin
  if auth.uid() is not null then
    k := 'u:' || auth.uid()::text;
    lim := 60;   -- Anfragen pro Tag mit Konto
  else
    k := 'ip:' || left(coalesce(nullif(p_ip, ''), 'unbekannt'), 64);
    lim := 10;   -- Anfragen pro Tag ohne Konto
  end if;
  insert into public.ai_usage (who, day, n) values (k, current_date, 1)
  on conflict (who, day) do update set n = public.ai_usage.n + 1
  returning n into cnt;
  delete from public.ai_usage where day < current_date - 7;  -- alte Zähler aufräumen
  return cnt <= lim;
end;
$$;
grant execute on function public.use_ai_quota(text) to anon, authenticated;

-- 2) Eigenes Konto löschen (Pflicht für Google Play)
-- Löscht das Konto; die Gartendaten in app_data werden dabei automatisch mitgelöscht (on delete cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'nicht angemeldet';
  end if;
  delete from public.ai_usage where who = 'u:' || auth.uid()::text;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
