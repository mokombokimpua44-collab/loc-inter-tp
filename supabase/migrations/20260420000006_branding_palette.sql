-- Palette distincte des annuaires BTP type « place de marché » (teal + indigo)
update public.tenants
set
  branding = coalesce(branding, '{}'::jsonb)
    || jsonb_build_object(
      'primary', '#0D9488',
      'foreground', '#115E59',
      'logoUrl', '/brand/logo-btp-agent-pro.svg'
    )
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

update public.tenants
set
  branding = coalesce(branding, '{}'::jsonb)
    || jsonb_build_object(
      'primary', '#1E3A8A',
      'foreground', '#0C1929',
      'logoUrl', '/brand/logo-locintertp-direct.svg'
    )
where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
