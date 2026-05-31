# @locintertp/client — application publique

Next.js 16 (App Router), port **3000** par défaut.

| Zone | Rôle |
|------|------|
| `src/app/` | Routes, layouts, API routes côté client public |
| `src/components/` | UI, sections métier |
| `src/lib/` | Supabase, tenant, SEO, helpers |

Partage avec le monorepo : `@locintertp/shared`, `@locintertp/auth`, `@locintertp/ui`, `@locintertp/config`, `@locintertp/db`, `@locintertp/ai`.

**Étape 2** : auth utilisateur, profils, tenants et rôles (Supabase + schéma `public` dans `supabase/migrations/`).
