-- LOC INTER TP : nom public unifié, branding, Realtime sur les devis
-- Le slug technique « btp-agent-pro » peut rester ; le nom affiché côté base = LOC INTER TP.

update public.tenants
set
  name = 'LOC INTER TP',
  branding = coalesce(branding, '{}'::jsonb)
    || jsonb_build_object(
      'productName', 'LOC INTER TP',
      'tagline', 'Location professionnelle — disponibilité, prix nets, livraison',
      'internalCodeName', 'btp-agent-pro'
    )
where slug = 'btp-agent-pro';

-- Publication Realtime (admin : suivi des devis)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'quotes'
  ) then
    alter publication supabase_realtime add table public.quotes;
  end if;
end $$;
