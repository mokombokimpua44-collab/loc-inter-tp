-- Permet aux artisans loueur (sans owner_id) de mettre à jour le stock sur le tenant SaaS Vendée
drop policy if exists "tools_update" on public.tools;

create policy "tools_update" on public.tools
  for update using (
    auth.uid() = owner_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or exists (
      select 1 from public.tenant_memberships m
      where m.tenant_id = tools.tenant_id and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff', 'loueur')
    )
    or (
      tools.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('loueur', 'admin')
      )
    )
  );
