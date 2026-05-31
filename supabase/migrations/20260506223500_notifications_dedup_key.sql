-- LOC INTER TP — Déduplication notifications (ex: invoice_due) via dedup_key.

alter table public.notifications
  add column if not exists dedup_key text;

comment on column public.notifications.dedup_key is
  'Clé de déduplication applicative (ex: invoice_due:<invoice_id>:<yyyy-mm-dd>).';

-- Unicité par utilisateur + type + dedup_key (quand renseigné)
create unique index if not exists notifications_dedup_uidx
  on public.notifications (user_id, type, dedup_key)
  where dedup_key is not null and dedup_key <> '';

