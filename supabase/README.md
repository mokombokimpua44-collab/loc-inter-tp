# Migrations Supabase

Fichiers SQL versionnés dans `migrations/`, appliqués dans l’ordre des préfixes date (`YYYYMMDDHHMMSS_*.sql`).

- **Public** : `profiles`, `tenants`, RBAC, `auth_events`, etc.
- **Prisma / autre** : schémas additionnels gérés côté `packages/db` si besoin.

```bash
# Exemple (CLI Supabase installée)
supabase db push
# ou application manuelle dans le SQL Editor du projet
```

Variables typiques : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement).
