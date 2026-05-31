-- Aligner agences, visuels catalogue et branding tenant avec la Vendée (bases déjà initialisées).

update public.agencies set
  nom = 'LOC INTER TP — La Roche-sur-Yon',
  adresse = '45 cours Duplessis-Grémillon, 85000 La Roche-sur-Yon',
  lat = 46.6705,
  lng = -1.4266,
  zone_km = 35
where id = '11111111-1111-1111-1111-111111111101';

update public.agencies set
  nom = 'LOC INTER TP — Les Sables-d''Olonne',
  adresse = 'ZA Les Jacquets, 85180 Les Sables-d''Olonne',
  lat = 46.4969,
  lng = -1.7847,
  zone_km = 30
where id = '11111111-1111-1111-1111-111111111102';

update public.tools set images = array['https://images.unsplash.com/photo-1565043666747-69f6646db940?w=800']
where id = '22222222-2222-2222-2222-222222222202';

update public.tools set images = array['https://images.unsplash.com/photo-1615873968403-89e068629265?w=800']
where id = '22222222-2222-2222-2222-222222222203';

update public.tenants set branding = coalesce(branding, '{}'::jsonb)
  || jsonb_build_object(
    'city', 'La Roche-sur-Yon',
    'region', 'Pays de la Loire',
    'tagline', 'Location BTP en Vendée — dispo et tarifs clairs'
  )
where slug = 'loc-inter-tp';
