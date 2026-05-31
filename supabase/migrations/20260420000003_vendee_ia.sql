-- BTP Agent Pro — IA Vendée : tarifs réf., villes, devis partagés, RDV, profils SaaS
-- Prérequis : 20260420000002

create extension if not exists "pgcrypto";

-- Profils artisan / abonnement
alter table public.profiles add column if not exists company_name text;
alter table public.profiles add column if not exists subscription_status text not null default 'inactive';
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists stripe_subscription_id text;

-- Devis enrichis (IA)
alter table public.quotes add column if not exists share_token text;
alter table public.quotes add column if not exists ai_payload jsonb not null default '{}';
alter table public.quotes add column if not exists title text;

create unique index if not exists quotes_share_token_uidx
  on public.quotes (share_token)
  where share_token is not null;

-- Tarifs indicatifs (nacelle, mini-pelle, etc.)
create table if not exists public.tariff_refs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  slug text not null,
  label text not null,
  price_per_day_cents integer not null check (price_per_day_cents >= 0),
  category text not null,
  reference_note text,
  unique (tenant_id, slug)
);

create index if not exists tariff_refs_tenant_idx on public.tariff_refs (tenant_id);

-- Villes Vendée + distance depuis hub La Roche
create table if not exists public.vendee_cities (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  slug text not null,
  name text not null,
  distance_km_from_hub integer not null default 0,
  unique (tenant_id, slug)
);

-- RDV (SMS côté app)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  client_name text not null,
  client_phone text not null,
  city text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  notes text,
  twilio_sid text,
  created_at timestamptz not null default now(),
  constraint appointments_dates check (ends_at > starts_at)
);

create index if not exists appointments_tenant_idx on public.appointments (tenant_id);
create index if not exists appointments_user_idx on public.appointments (user_id);

-- Catalogue SaaS Vendée visible (landing + outils démo)
update public.tenants
set
  allow_public_catalog = true,
  branding = coalesce(branding, '{}'::jsonb) || jsonb_build_object(
    'productName', 'BTP Agent Pro',
    'tagline', 'Devis, stock et rendez-vous pour les artisans en Vendée',
    'primary', '#0D9488',
    'foreground', '#115E59',
    'logoUrl', '/brand/logo-btp-agent-pro.svg',
    'city', 'La Roche-sur-Yon',
    'region', 'Vendée'
  )
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Référentiel tarifs & villes (tenant BTP Agent Pro)
insert into public.tariff_refs (tenant_id, slug, label, price_per_day_cents, category, reference_note)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'nacelle-12m', 'Nacelle articulée 12 m', 25000, 'btp', 'Prix indicatif type Kiloutou / Loxam'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'mini-pelle-18t', 'Mini-pelle 1,8 t', 18000, 'btp', 'Réf. loc pro chantier'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'nacelle-ciseaux-8m', 'Nacelle ciseaux 8 m', 14000, 'btp', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'compacteur-plaque', 'Plaque vibrante', 4500, 'btp', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'echafaudage-40m2', 'Échafaudage 40 m²', 22000, 'btp', null)
on conflict (tenant_id, slug) do update set
  label = excluded.label,
  price_per_day_cents = excluded.price_per_day_cents,
  reference_note = excluded.reference_note;

insert into public.vendee_cities (tenant_id, slug, name, distance_km_from_hub)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'la-roche', 'La Roche-sur-Yon', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'sables', 'Les Sables-d''Olonne', 45),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'montaigu', 'Montaigu-Vendée', 28)
on conflict (tenant_id, slug) do update set
  name = excluded.name,
  distance_km_from_hub = excluded.distance_km_from_hub;

-- Agences Vendée (hub + zones)
insert into public.agencies (id, tenant_id, nom, adresse, lat, lng, zone_km) values
(
  '44444444-4444-4444-4444-444444444401',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'BTP Agent Pro — La Roche',
  'Parc d''activités Ouest, 85000 La Roche-sur-Yon',
  46.6705,
  -1.4260,
  40
),
(
  '44444444-4444-4444-4444-444444444402',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Zone Les Sables',
  'ZA Océane, 85180 Les Sables-d''Olonne',
  46.4967,
  -1.7847,
  35
),
(
  '44444444-4444-4444-4444-444444444403',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Montaigu Chantier',
  'ZA Les landes, 85600 Montaigu-Vendée',
  46.9737,
  -1.3106,
  30
)
on conflict (id) do update set
  tenant_id = excluded.tenant_id,
  nom = excluded.nom,
  adresse = excluded.adresse,
  lat = excluded.lat,
  lng = excluded.lng,
  zone_km = excluded.zone_km;

-- 20 outils Vendée (tenant SaaS)
insert into public.tools (
  id, tenant_id, slug, title, description, category, subcategory,
  price_per_day_cents, agence_id, images, specs, stock_status, is_published
) values
('55555555-5555-5555-5555-555555555501', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-nacelle-12m', 'Nacelle articulée 12 m', 'Hauteur travail 12 m — ref. loc pro', 'btp', 'Nacelles', 25000, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=88'], '{"hauteur_m":"12"}', 'available', true),
('55555555-5555-5555-5555-555555555502', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-nacelle-15m', 'Nacelle télescopique 15 m', 'Panier 230 kg', 'btp', 'Nacelles', 28000, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1600&q=88'], '{"hauteur_m":"15"}', 'available', true),
('55555555-5555-5555-5555-555555555503', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-nacelle-ciseaux-10m', 'Nacelle ciseaux 10 m', 'Intérieur / extérieur', 'btp', 'Nacelles', 14000, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&w=1600&q=88'], '{"hauteur_m":"10"}', 'limited', true),
('55555555-5555-5555-5555-555555555504', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-mini-pelle-18', 'Mini-pelle 1,8 t', 'Chenilles caoutchouc', 'btp', 'Mini-pelles', 18000, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=1600&q=88'], '{"poids_t":"1.8"}', 'available', true),
('55555555-5555-5555-5555-555555555505', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-mini-pelle-25', 'Mini-pelle 2,5 t', '3 godets', 'btp', 'Mini-pelles', 21000, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&w=1600&q=88'], '{"poids_t":"2.5"}', 'available', true),
('55555555-5555-5555-5555-555555555506', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-chariot-telescopique', 'Chariot télescopique 3 t', 'Reach 10 m', 'btp', 'Manutention', 22000, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=88'], '{"cap_t":"3"}', 'limited', true),
('55555555-5555-5555-5555-555555555507', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-plaque-vib', 'Plaque vibrante 140 kg', 'Compactage sol', 'btp', 'Compactage', 4500, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=88'], '{"masse_kg":"140"}', 'available', true),
('55555555-5555-5555-5555-555555555508', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-group-electro', 'Groupe électrogène 8 kVA', 'Silencieux', 'btp', 'Énergie', 4200, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=1600&q=88'], '{"kva":"8"}', 'available', true),
('55555555-5555-5555-5555-555555555509', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-betonniere', 'Bétonnière 160 L', '230 V', 'btp', 'Béton', 2800, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=88'], '{"volume_l":"160"}', 'available', true),
('55555555-5555-5555-5555-555555555510', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-echafaudage', 'Échafaudage multidirectionnel 60 m²', 'Montage possible', 'btp', 'Échafaudages', 24000, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=88'], '{"surface_m2":"60"}', 'limited', true),
('55555555-5555-5555-5555-555555555511', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-scie-sol', 'Scie à sol 450 mm', 'Eau', 'btp', 'Découpe', 5500, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=88'], '{"diam_mm":"450"}', 'available', true),
('55555555-5555-5555-5555-555555555512', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-aspirateur-indus', 'Aspirateur eau/poussières', 'HEPA', 'plomberie', 'Aspiration', 2800, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1600&q=88'], '{}', 'available', true),
('55555555-5555-5555-5555-555555555513', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-poste-mig', 'Poste MIG/MAG 200 A', 'Fil fourré', 'plomberie', 'Soudure', 3500, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1600&q=88'], '{"ampere":"200"}', 'available', true),
('55555555-5555-5555-5555-555555555514', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-cintreuse', 'Cintreuse tubes cuivre', '12–28 mm', 'plomberie', 'Outils', 3800, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=88'], '{}', 'limited', true),
('55555555-5555-5555-5555-555555555515', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-camera-canal', 'Caméra canalisation 40 m', 'HD', 'plomberie', 'Inspection', 4800, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1600&q=88'], '{"longueur_m":"40"}', 'available', true),
('55555555-5555-5555-5555-555555555516', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-pompe-vide', 'Pompe vide-chantier', '75 L/min', 'plomberie', 'Pompes', 2400, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=1600&q=88'], '{}', 'available', true),
('55555555-5555-5555-5555-555555555517', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-deboucheur', 'Déboucheur flexible 20 m', 'Ø 50–125', 'plomberie', 'Débouchage', 4000, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=88'], '{}', 'available', true),
('55555555-5555-5555-5555-555555555518', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-sertisseuse-per', 'Sertisseuse PER', '16–32', 'plomberie', 'Outils', 2600, '44444444-4444-4444-4444-444444444401', array['https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1600&q=88'], '{}', 'available', true),
('55555555-5555-5555-5555-555555555519', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-detecteur-fuite', 'Détecteur fuite ultrason', 'Casque', 'plomberie', 'Diagnostic', 3200, '44444444-4444-4444-4444-444444444402', array['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1600&q=88'], '{}', 'limited', true),
('55555555-5555-5555-5555-555555555520', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'vendee-nettoyeur-hp', 'Nettoyeur HP 150 bar', 'Eau froide', 'plomberie', 'Nettoyage', 3000, '44444444-4444-4444-4444-444444444403', array['https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=1600&q=88'], '{"bar":"150"}', 'available', true)
on conflict (id) do nothing;

-- Quotas dispo exemple
insert into public.tool_date_availability (tool_id, d, status) values
('55555555-5555-5555-5555-555555555501', current_date + 2, 'limited'),
('55555555-5555-5555-5555-555555555504', current_date + 3, 'full')
on conflict (tool_id, d) do nothing;

-- RLS nouvelles tables
alter table public.tariff_refs enable row level security;
alter table public.vendee_cities enable row level security;
alter table public.appointments enable row level security;

drop policy if exists "tariff_refs_select" on public.tariff_refs;
create policy "tariff_refs_select" on public.tariff_refs
  for select using (
    exists (
      select 1 from public.tenants t
      where t.id = tariff_refs.tenant_id
        and (
          t.allow_public_catalog = true
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = tariff_refs.tenant_id and m.user_id = auth.uid()
          )
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
        )
    )
  );

drop policy if exists "vendee_cities_select" on public.vendee_cities;
create policy "vendee_cities_select" on public.vendee_cities
  for select using (
    exists (
      select 1 from public.tenants t
      where t.id = vendee_cities.tenant_id
        and (
          t.allow_public_catalog = true
          or exists (
            select 1 from public.tenant_memberships m
            where m.tenant_id = vendee_cities.tenant_id and m.user_id = auth.uid()
          )
          or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
        )
    )
  );

drop policy if exists "appointments_select" on public.appointments;
drop policy if exists "appointments_insert" on public.appointments;
drop policy if exists "appointments_update" on public.appointments;
drop policy if exists "appointments_delete" on public.appointments;

create policy "appointments_select" on public.appointments
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = appointments.tenant_id and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "appointments_insert" on public.appointments
  for insert with check (
    user_id = auth.uid()
    and (
      exists (
        select 1 from public.tenant_memberships m
        where m.tenant_id = appointments.tenant_id and m.user_id = auth.uid()
      )
      or (
        appointments.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
        and exists (
          select 1 from public.profiles p
          where p.id = auth.uid() and p.role in ('loueur', 'admin')
        )
      )
    )
  );

create policy "appointments_update" on public.appointments
  for update using (
    user_id = auth.uid()
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = appointments.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
  );

create policy "appointments_delete" on public.appointments
  for delete using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Quotes : lecture artisan loueur (SaaS Vendée sans membership formel)
drop policy if exists "quotes_select" on public.quotes;
create policy "quotes_select" on public.quotes
  for select using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
    )
    or (
      quotes.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  );

-- Quotes : inclure rôle loueur
drop policy if exists "quotes_insert" on public.quotes;
drop policy if exists "quotes_update" on public.quotes;
drop policy if exists "quotes_delete" on public.quotes;

create policy "quotes_insert" on public.quotes
  for insert with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or (
      quotes.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  );

create policy "quotes_update" on public.quotes
  for update using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or (
      quotes.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  )
  with check (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or (
      quotes.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  );

create policy "quotes_delete" on public.quotes
  for delete using (
    exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = quotes.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or (
      quotes.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  );

alter publication supabase_realtime add table public.appointments;
