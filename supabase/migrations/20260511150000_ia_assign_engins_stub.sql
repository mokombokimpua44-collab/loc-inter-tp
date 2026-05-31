-- Stub RPC pour « IA auto-assign » (fallback si l’Edge Function n’est pas déployée).
-- Préférez : supabase.functions.invoke('ia_assign_engins', { body: { chantier_id, location } })
-- Voir supabase/functions/ia_assign_engins/index.ts

create or replace function public.ia_assign_engins (
  chantier_id uuid,
  location jsonb default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if chantier_id is null then
    return jsonb_build_object(
      'ok', false,
      'error', 'chantier_id requis'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'chantier_id', chantier_id,
    'location', coalesce(location, 'null'::jsonb),
    'planning', '{}'::jsonb,
    'message',
      'LOC INTER TP — Fonction stub : connecter l’Edge Function ou la logique d’affectation réelle.'
  );
end;
$$;

comment on function public.ia_assign_engins (uuid, jsonb) is
  'Placeholder affectation engins ; retour JSON pour fusion côté app.';

grant execute on function public.ia_assign_engins (uuid, jsonb) to authenticated, service_role;
