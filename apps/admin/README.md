# @locintertp/admin — console interne (plateforme opérations)

Next.js 16 (App Router), port **3001** (voir `package.json` : `next dev -p 3001`).

| Zone | Rôle |
|------|------|
| `src/app/(console)/` | Shell opérationnel (clients, devis, IA, etc.) |
| `src/app/login/` | Authentification dédiée console |
| `src/lib/` | Supabase, contrôle d’accès (`ops-access`) |

Ne pas exposer cette app comme site public : déploiement séparé ou protection réseau / auth renforcée.

**Étape 2** : aligner les garde-fous auth avec le schéma Supabase (rôles plateforme vs tenant).
