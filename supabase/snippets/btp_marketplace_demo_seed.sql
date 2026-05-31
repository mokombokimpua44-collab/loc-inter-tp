-- LOC INTER TP — Données démo marketplace (btp-marketplace)
-- Exécuter dans Supabase SQL Editor (rôle service / postgres) ou `supabase db execute`.
--
-- A) 10 engins BTP France (id fixes → ré-exécution = upsert)
--    Sans auteur (user_id / published_by NULL) : catalogue + chatbot sans comptes.
-- B) Après création manuelle des 3 comptes Auth (voir e-mails ci-dessous) :
--    exécuter la section « Profils démo » pour forcer free / pro / enterprise.
-- C) Option : ré-attribuer les engins aux 3 comptes (10 lignes) — exécuter
--    « Répartition par utilisateur démo » uniquement si les 3 users existent.
--
-- Comptes démo (à créer dans Supabase → Authentication → Users) :
--   • demo-free@loc-inter-tp.demo      — plan Free (3 publis / mois)
--   • demo-pro@loc-inter-tp.demo        — Pro
--   • demo-enterprise@loc-inter-tp.demo — Enterprise
-- Mot de passe : à définir (ex. partagé en interne uniquement, jamais en repo).

-- ---------------------------------------------------------------------------
-- A) Catalogue : 10 engins (référence chatbot ex. « pelle nantes »)
-- ---------------------------------------------------------------------------
insert into public.engins (
  id,
  ville,
  type,
  prix_jour,
  tel,
  status,
  availability,
  featured,
  user_id,
  published_by
)
values
  (
    'a1e00001-0000-4000-8000-000000000001'::uuid,
    'Nantes',
    'Pelle hydraulique 8 t',
    420.00,
    '+33 2 40 00 00 01',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000002'::uuid,
    'Paris 15e',
    'Nacelle articulée 12 m',
    280.00,
    '+33 1 40 00 00 02',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000003'::uuid,
    'Lyon',
    'Grue mobile 40 t',
    1200.00,
    '+33 4 00 00 00 03',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000004'::uuid,
    'Marseille',
    'Mini-pelle 2,5 t',
    195.00,
    '+33 4 00 00 00 04',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000005'::uuid,
    'Toulouse',
    'Nacelle ciseaux 8 m',
    150.00,
    '+33 5 00 00 00 05',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000006'::uuid,
    'Lille',
    'Compacteur tandem',
    320.00,
    '+33 3 00 00 00 06',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000007'::uuid,
    'Bordeaux',
    'Chariot télescopique 4 t',
    240.00,
    '+33 5 00 00 00 07',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000008'::uuid,
    'Nice',
    'Pelle longue portée 20 t',
    580.00,
    '+33 4 00 00 00 08',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-000000000009'::uuid,
    'Strasbourg',
    'Grue à montage rapide',
    850.00,
    '+33 3 00 00 00 09',
    'disponible',
    'available',
    false,
    null,
    null
  ),
  (
    'a1e00001-0000-4000-8000-00000000000a'::uuid,
    'Rennes',
    'Dumper articulé 16 t',
    180.00,
    '+33 2 00 00 00 10',
    'disponible',
    'available',
    false,
    null,
    null
  )
on conflict (id) do update set
  ville = excluded.ville,
  type = excluded.type,
  prix_jour = excluded.prix_jour,
  tel = excluded.tel,
  status = excluded.status,
  availability = excluded.availability,
  featured = excluded.featured;

-- ---------------------------------------------------------------------------
-- B) Profils démo : paliers (après création des users Auth identiques aux e-mails)
-- ---------------------------------------------------------------------------
update public.profiles p
set plan = 'free'
from auth.users u
where p.id = u.id
  and u.email = 'demo-free@loc-inter-tp.demo';

update public.profiles p
set plan = 'pro'
from auth.users u
where p.id = u.id
  and u.email = 'demo-pro@loc-inter-tp.demo';

update public.profiles p
set plan = 'enterprise'
from auth.users u
where p.id = u.id
  and u.email = 'demo-enterprise@loc-inter-tp.demo';

-- Rôle loueur pour parcours « pro publie » (optionnel)
update public.profiles p
set role = 'loueur'
from auth.users u
where p.id = u.id
  and u.email in (
    'demo-free@loc-inter-tp.demo',
    'demo-pro@loc-inter-tp.demo',
    'demo-enterprise@loc-inter-tp.demo'
  );

-- ---------------------------------------------------------------------------
-- C) Répartition : 3 + 4 + 3 engins par compte (remplace les NULL ci-dessus)
--    Ignorer les lignes si les users n’existent pas encore (requête no-op).
-- ---------------------------------------------------------------------------
do $$
declare
  id_free uuid;
  id_pro uuid;
  id_ent uuid;
begin
  select id into id_free from auth.users where email = 'demo-free@loc-inter-tp.demo' limit 1;
  select id into id_pro from auth.users where email = 'demo-pro@loc-inter-tp.demo' limit 1;
  select id into id_ent from auth.users where email = 'demo-enterprise@loc-inter-tp.demo' limit 1;

  if id_free is null or id_pro is null or id_ent is null then
    raise notice 'Comptes démo incomplets : garder engins sans auteur ou créer les 3 users Auth.';
    return;
  end if;

  update public.engins set user_id = id_free, published_by = id_free
  where id in (
    'a1e00001-0000-4000-8000-000000000001'::uuid,
    'a1e00001-0000-4000-8000-000000000002'::uuid,
    'a1e00001-0000-4000-8000-000000000003'::uuid
  );

  update public.engins set user_id = id_pro, published_by = id_pro
  where id in (
    'a1e00001-0000-4000-8000-000000000004'::uuid,
    'a1e00001-0000-4000-8000-000000000005'::uuid,
    'a1e00001-0000-4000-8000-000000000006'::uuid,
    'a1e00001-0000-4000-8000-000000000007'::uuid
  );

  update public.engins set user_id = id_ent, published_by = id_ent, featured = true
  where id in (
    'a1e00001-0000-4000-8000-000000000008'::uuid,
    'a1e00001-0000-4000-8000-000000000009'::uuid,
    'a1e00001-0000-4000-8000-00000000000a'::uuid
  );
end $$;
