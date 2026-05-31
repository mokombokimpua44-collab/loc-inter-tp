-- PROMPT 2 — annonces matériel : champs étendus + bucket Storage "equipment"

-- Bucket photos annonces (public, même politique que tool-images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'equipment',
  'equipment',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do nothing;

drop policy if exists "equipment_public_read" on storage.objects;
create policy "equipment_public_read" on storage.objects
  for select using (bucket_id = 'equipment');

drop policy if exists "equipment_authenticated_insert" on storage.objects;
create policy "equipment_authenticated_insert" on storage.objects
  for insert with check (
    bucket_id = 'equipment'
    and auth.role() = 'authenticated'
  );

drop policy if exists "equipment_authenticated_update" on storage.objects;
create policy "equipment_authenticated_update" on storage.objects
  for update using (bucket_id = 'equipment' and auth.role() = 'authenticated');

drop policy if exists "equipment_authenticated_delete" on storage.objects;
create policy "equipment_authenticated_delete" on storage.objects
  for delete using (bucket_id = 'equipment' and auth.role() = 'authenticated');

-- Catégories BTP élargies (conserve btp / plomberie existants)
alter table public.tools drop constraint if exists tools_category_check;
alter table public.tools add constraint tools_category_check check (
  category in (
    'btp',
    'plomberie',
    'nacelle_elevateur',
    'terrassement',
    'compactage',
    'beton_mortier',
    'energie_air',
    'echafaudage',
    'manutention',
    'decoupe_percage',
    'forage',
    'aspiration_nettoyage',
    'autre'
  )
);

alter table public.tools add column if not exists deposit_cents integer not null default 0
  check (deposit_cents >= 0);
alter table public.tools add column if not exists location_city text;
alter table public.tools add column if not exists location_lat double precision;
alter table public.tools add column if not exists location_lng double precision;
alter table public.tools add column if not exists availability_start date;
alter table public.tools add column if not exists availability_end date;
alter table public.tools add column if not exists condition_grade text;
alter table public.tools add column if not exists eco_label boolean not null default false;

comment on column public.tools.deposit_cents is 'Caution / dépôt de garantie en centimes';
comment on column public.tools.condition_grade is 'État du matériel (neuf, bon, etc.)';
comment on column public.tools.eco_label is 'Matériel avec label éco / faible émission';
