-- À coller dans Supabase SQL Editor si la table public.engins existe
-- (migration : supabase/migrations/20260510120000_engins_realtime_dev.sql).
-- Colonne status : défaut 'disponible' si omise.

INSERT INTO public.engins (type, ville, prix_jour, tel) VALUES
  ('Nacelle P406D', 'Paris 3km', 280, '01 23 45 67 89'),
  ('Pelle 20T', 'Nantes centre', 450, '02 98 76 54 32'),
  ('Grue araignée 18m', 'Marseille', 220, '04 56 78 90 12');
