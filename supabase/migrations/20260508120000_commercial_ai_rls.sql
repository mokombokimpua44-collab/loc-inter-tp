-- Agent commercial (PROMPT 5) : mode dédié, métadonnées messages, accès lecteur créateur

alter table public.ai_conversations drop constraint if exists ai_conversations_mode_check;
alter table public.ai_conversations add constraint ai_conversations_mode_check
  check (mode in ('client', 'admin', 'context', 'commercial'));

alter table public.ai_conversation_messages
  add column if not exists metadata jsonb not null default '{}';

comment on column public.ai_conversation_messages.metadata is
  'Pièces jointes UI (cartes matériel, liens résa, résumé CA) — JSON contrôlé côté API.';

drop policy if exists "ai_conversation_messages_select" on public.ai_conversation_messages;
create policy "ai_conversation_messages_select" on public.ai_conversation_messages
  for select using (
    exists (
      select 1 from public.ai_conversations c
      join public.tenant_memberships m on m.tenant_id = c.tenant_id
      where c.id = ai_conversation_messages.conversation_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'admin', 'staff')
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    or exists (
      select 1 from public.ai_conversations c
      where c.id = ai_conversation_messages.conversation_id
        and c.created_by = auth.uid()
    )
  );
