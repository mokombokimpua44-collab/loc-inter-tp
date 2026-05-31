-- Storage bucket outils (images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tool-images',
  'tool-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']::text[]
)
on conflict (id) do nothing;

create policy "tool_images_public_read" on storage.objects
  for select using (bucket_id = 'tool-images');

create policy "tool_images_owner_write" on storage.objects
  for insert with check (
    bucket_id = 'tool-images'
    and auth.role() = 'authenticated'
  );

create policy "tool_images_owner_update" on storage.objects
  for update using (bucket_id = 'tool-images' and auth.role() = 'authenticated');

create policy "tool_images_owner_delete" on storage.objects
  for delete using (bucket_id = 'tool-images' and auth.role() = 'authenticated');

-- Seed: 2 agences Vendée (85) + 20 outils (ids fixes pour reproductibilité)
insert into public.agencies (id, nom, adresse, lat, lng, zone_km) values
(
  '11111111-1111-1111-1111-111111111101',
  'LOC INTER TP — La Roche-sur-Yon',
  '45 cours Duplessis-Grémillon, 85000 La Roche-sur-Yon',
  46.670500,
  -1.426600,
  35
),
(
  '11111111-1111-1111-1111-111111111102',
  'LOC INTER TP — Les Sables-d''Olonne',
  'ZA Les Jacquets, 85180 Les Sables-d''Olonne',
  46.496900,
  -1.784700,
  30
)
on conflict (id) do nothing;

-- Outils seed (sans owner: admin assignera en prod)
insert into public.tools (id, slug, title, description, category, subcategory, price_per_day_cents, agence_id, images, specs, stock_status) values
('22222222-2222-2222-2222-222222222201', 'nacelle-12m-haulotte', 'Nacelle articulée 12 m Haulotte', 'Hauteur de travail 12 m, panier 200 kg.', 'btp', 'Nacelles', 18500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800'], '{"puissance":"Diesel","hauteur_m":"12"}', 'available'),
('22222222-2222-2222-2222-222222222202', 'nacelle-ciseaux-10m', 'Nacelle ciseaux 10 m', 'Idéal intérieur / dallage.', 'btp', 'Nacelles', 12000, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1565043666747-69f6646db940?w=800'], '{"hauteur_m":"10"}', 'limited'),
('22222222-2222-2222-2222-222222222203', 'mini-pelle-1t7', 'Mini-pelle 1,7 t', 'Chenilles caoutchouc, 3 godets inclus.', 'btp', 'Mini-pelles', 9500, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1615873968403-89e068629265?w=800'], '{"poids_t":"1.7"}', 'available'),
('22222222-2222-2222-2222-222222222204', 'mini-pelle-2t5', 'Mini-pelle 2,5 t', 'Brise-roche option.', 'btp', 'Mini-pelles', 14000, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800'], '{"poids_t":"2.5"}', 'available'),
('22222222-2222-2222-2222-222222222205', 'compacteur-plaque', 'Plaque vibrante 140 kg', 'Sol et tranchées.', 'btp', 'Compactage', 4500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800'], '{"masse_kg":"140"}', 'available'),
('22222222-2222-2222-2222-222222222206', 'generateur-6kva', 'Groupe électrogène 6 kVA', 'Silencieux, 230 V.', 'btp', 'Énergie', 3500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=800'], '{"kva":"6"}', 'limited'),
('22222222-2222-2222-2222-222222222207', 'echafaudage-80m2', 'Échafaudage multidirectionnel 80 m²', 'Montage possible sur devis.', 'btp', 'Échafaudages', 28000, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800'], '{"surface_m2":"80"}', 'unavailable'),
('22222222-2222-2222-2222-222222222208', 'betonniere-160l', 'Bétonnière électrique 160 L', 'Courant 230 V.', 'btp', 'Béton', 2500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1504917595217-d002dc585bcf?w=800'], '{"volume_l":"160"}', 'available'),
('22222222-2222-2222-2222-222222222209', 'scie-sol-450mm', 'Scie à sol 450 mm', 'Aspiration eau.', 'btp', 'Découpe', 5500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800'], '{"diam_mm":"450"}', 'available'),
('22222222-2222-2222-2222-222222222210', 'chariot-elevateur-25t', 'Chariot télescopique 2,5 t', 'Reach 7 m.', 'btp', 'Manutention', 16000, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800'], '{"cap_t":"2.5"}', 'limited'),
('22222222-2222-2222-2222-222222222211', 'foreuse-carotteuse', 'Carotteuse Ø 160 mm', 'Eau et aspiration.', 'btp', 'Forage', 4200, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800'], '{"diam_mm":"160"}', 'available'),
('22222222-2222-2222-2222-222222222212', 'aspirateur-industriel', 'Aspirateur eau/poussières 1400 W', 'Filtre HEPA.', 'plomberie', 'Aspiration', 2800, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'], '{"watt":"1400"}', 'available'),
('22222222-2222-2222-2222-222222222213', 'machine-a-souder-mig', 'Poste MIG/MAG 180 A', 'Fil fourré inclus.', 'plomberie', 'Soudure', 3200, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800'], '{"ampere":"180"}', 'available'),
('22222222-2222-2222-2222-222222222214', 'cintreuse-tubes', 'Cintreuse électrique tubes cuivre 12–28 mm', 'Formeuse multi-rayons.', 'plomberie', 'Outils', 3800, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1581244277943-fe4a9c77794c?w=800'], '{"diam_mm":"12-28"}', 'limited'),
('22222222-2222-2222-2222-222222222215', 'camera-inspection', 'Caméra canalisation 30 m', 'Enregistrement HD.', 'plomberie', 'Inspection', 4500, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800'], '{"longueur_m":"30"}', 'available'),
('22222222-2222-2222-2222-222222222216', 'pompe-vide-chantier', 'Pompe vide-chantier 1300 W', 'Débit 75 L/min.', 'plomberie', 'Pompes', 2200, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1542013936699-884328314987?w=800'], '{"debit_l_min":"75"}', 'available'),
('22222222-2222-2222-2222-222222222217', 'deboucheur-flexible', 'Déboucheur flexible 16 mm / 20 m', 'Pour canalisations Ø 50–125.', 'plomberie', 'Débouchage', 4000, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1581244277943-fe4a9c77794c?w=800'], '{"longueur_m":"20"}', 'available'),
('22222222-2222-2222-2222-222222222218', 'sertisseuse-per', 'Sertisseuse PER + inserts', 'Mâchoires 16–32.', 'plomberie', 'Outils', 2600, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800'], '{"diam_mm":"16-32"}', 'available'),
('22222222-2222-2222-2222-222222222219', 'detecteur-fuite', 'Détecteur de fuite ultrason', 'Casque inclus.', 'plomberie', 'Diagnostic', 3100, '11111111-1111-1111-1111-111111111101', array['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'], '{}', 'limited'),
('22222222-2222-2222-2222-222222222220', 'nettoyeur-haute-pression', 'Nettoyeur HP 150 bar', 'Eau froide.', 'plomberie', 'Nettoyage', 2900, '11111111-1111-1111-1111-111111111102', array['https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=800'], '{"bar":"150"}', 'available')
on conflict (id) do nothing;

-- Quelques jours de dispo variés (exemple)
insert into public.tool_date_availability (tool_id, d, status) values
('22222222-2222-2222-2222-222222222201', current_date + 1, 'full'),
('22222222-2222-2222-2222-222222222201', current_date + 2, 'full'),
('22222222-2222-2222-2222-222222222202', current_date + 3, 'limited'),
('22222222-2222-2222-2222-222222222203', current_date + 5, 'none')
on conflict (tool_id, d) do nothing;
