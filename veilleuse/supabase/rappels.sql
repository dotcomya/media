-- Nous 3 : rappels (notification à l'heure du prochain repas, sur chaque téléphone abonné).
-- À coller une fois dans Supabase → SQL Editor → Run, APRÈS avoir déployé la fonction
-- « nous3-rappels » (supabase/functions/nous3-rappels/index.ts). Peut être relancé sans risque.

-- Téléphones abonnés (un par abonnement du navigateur), rappels déjà envoyés, clés du serveur.
create table if not exists public.veilleuse_push (
  endpoint text primary key,
  family text not null check (length(family) >= 12),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.veilleuse_push_sent (
  family text primary key,
  feed_id text not null,
  sent_at timestamptz not null default now()
);

create table if not exists public.veilleuse_push_keys (
  id integer primary key default 1 check (id = 1),
  public_key text not null,
  private_jwk jsonb not null
);

-- Seule la fonction (clé secrète) y touche : aucune règle pour les téléphones.
alter table public.veilleuse_push enable row level security;
alter table public.veilleuse_push_sent enable row level security;
alter table public.veilleuse_push_keys enable row level security;
revoke all on public.veilleuse_push, public.veilleuse_push_sent, public.veilleuse_push_keys from anon, authenticated;
grant select, insert, update, delete on public.veilleuse_push, public.veilleuse_push_sent, public.veilleuse_push_keys to service_role;
grant select on public.veilleuse_entries to service_role;

-- Chaque minute, la fonction envoie les rappels arrivés à échéance.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'nous3-rappels',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://xudecyncmjwrykzobgqh.supabase.co/functions/v1/nous3-rappels',
    headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_lyS5fCJ7Gai_LA23Yyygpw_gkMqhkTo"}'::jsonb,
    body := '{"action": "minute"}'::jsonb
  );
  $$
);
