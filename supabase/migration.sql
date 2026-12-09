-- Migration "e4k_english4kids_bootcamp" (déjà appliquée).
-- Tables préfixées e4k_, RLS activé sans policy : accès uniquement via les fonctions RPC ci-dessous, avec le code joueur secret.
create table if not exists public.e4k_learners (
  key uuid primary key,
  name text not null default 'Learner',
  created_at timestamptz not null default now()
);
create table if not exists public.e4k_attempts (
  id bigint generated always as identity primary key,
  learner_key uuid not null references public.e4k_learners(key) on delete cascade,
  day int not null check (day between 1 and 8),
  activity text not null,
  item text not null,
  score int not null check (score between 0 and 100),
  transcript text,
  created_at timestamptz not null default now()
);
create index if not exists e4k_attempts_learner_idx on public.e4k_attempts(learner_key, day);
alter table public.e4k_learners enable row level security;
alter table public.e4k_attempts enable row level security;

create or replace function public.e4k_upsert_learner(p_key uuid, p_name text)
returns void language sql security definer set search_path = public as $$
  insert into public.e4k_learners(key, name) values (p_key, left(coalesce(nullif(p_name,''),'Learner'),40))
  on conflict (key) do update set name = excluded.name;
$$;

create or replace function public.e4k_log_attempt(p_key uuid, p_day int, p_activity text, p_item text, p_score int, p_transcript text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.e4k_learners where key = p_key) then
    insert into public.e4k_learners(key) values (p_key);
  end if;
  insert into public.e4k_attempts(learner_key, day, activity, item, score, transcript)
  values (p_key, p_day, left(p_activity,40), left(p_item,300), greatest(0,least(100,p_score)), left(p_transcript,300));
end; $$;

create or replace function public.e4k_get_progress(p_key uuid)
returns table(day int, activity text, item text, best_score int, tries bigint, last_at timestamptz)
language sql security definer set search_path = public stable as $$
  select a.day, a.activity, a.item, max(a.score)::int, count(*), max(a.created_at)
  from public.e4k_attempts a where a.learner_key = p_key
  group by a.day, a.activity, a.item;
$$;

create or replace function public.e4k_get_learner(p_key uuid)
returns table(name text) language sql security definer set search_path = public stable as $$
  select l.name from public.e4k_learners l where l.key = p_key;
$$;

revoke all on function public.e4k_upsert_learner(uuid,text) from public;
revoke all on function public.e4k_log_attempt(uuid,int,text,text,int,text) from public;
revoke all on function public.e4k_get_progress(uuid) from public;
revoke all on function public.e4k_get_learner(uuid) from public;
grant execute on function public.e4k_upsert_learner(uuid,text) to anon, authenticated;
grant execute on function public.e4k_log_attempt(uuid,int,text,text,int,text) to anon, authenticated;
grant execute on function public.e4k_get_progress(uuid) to anon, authenticated;
grant execute on function public.e4k_get_learner(uuid) to anon, authenticated;

-- Migration 2 : prénoms des amis (insérés dans les histoires).
alter table public.e4k_learners add column if not exists friends text[] not null default '{}';
create or replace function public.e4k_get_learner_v2(p_key uuid)
returns table(name text, friends text[]) language sql security definer set search_path = public stable as $$
  select l.name, l.friends from public.e4k_learners l where l.key = p_key;
$$;
revoke all on function public.e4k_get_learner_v2(uuid) from public;
grant execute on function public.e4k_get_learner_v2(uuid) to anon, authenticated;

-- Migration 3 : une vidéo YouTube par jour (round Écoute), saisie dans l'espace parent.
create table if not exists public.e4k_videos (
  learner_key uuid not null references public.e4k_learners(key) on delete cascade,
  day int not null check (day between 1 and 8),
  url text not null,
  updated_at timestamptz not null default now(),
  primary key (learner_key, day)
);
alter table public.e4k_videos enable row level security;
-- fonctions e4k_get_videos(p_key) et e4k_set_video(p_key, p_day, p_url) : voir l'historique des migrations Supabase.

-- Comptes (identifiant + mot de passe bcrypt), tables préfixées fighter_
-- fighter_accounts(username, pass_hash, learner_key → e4k_learners.key, failed, locked_until)
-- RPC : fighter_login, fighter_signup, fighter_set_password, fighter_account_name (security definer, verrou 10 min après 5 échecs)
