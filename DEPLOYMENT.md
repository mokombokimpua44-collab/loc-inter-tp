# LOCINTER.TP — déploiement (local & Vercel)

## Contrôle avant mise en ligne

```bash
npm run release
```

(`lint` + `build` + marque + URLs Unsplash). Avec réseau limité : `SKIP_IMAGE_HEAD=1 npm run release`.

## Auth Supabase — schéma RBAC & audit (`20260422000000_auth_rbac_and_events.sql`)

- Applique la migration après les migrations existantes : tables `app_roles`, `app_permissions`, `app_role_permissions`, colonne `tenant_memberships.app_role_slug`, table `auth_events`, triggers sur `auth.users` (création profil + adhésion tenant LOCINTER.TP par défaut) et synchronisation email sur `profiles`.
- **Service role** requis pour la page `/admin/users` (lecture agrégée via `loadAuthInsightsData`).
- Les utilisateurs voient leurs propres lignes dans `auth_events` (RLS) ; les événements côté client (`sign_in`, `sign_out`, `password_changed`) passent par `POST /api/auth/log-event`.
- Configurer **Supabase Auth** : confirmation e-mail, modèles de mail, URL de redirection du reset mot de passe vers `/auth/callback?next=/auth/update-password`.

## Prisma (`ai_platform`)

- Schéma : `packages/db/prisma/schema.prisma` (tables multi-tenant dans le schéma PostgreSQL **`ai_platform`**, sans écraser `public.*` Supabase).
- Migration SQL : `supabase/migrations/20260421000000_ai_platform_prisma.sql` (à appliquer sur la base Postgres Supabase).
- Variables : `DATABASE_URL` (voir `.env.example`). Après changement de schéma : `npm run prisma:generate --workspace=@locintertp/db` (ou `postinstall` à l’installation).
- Lier le tenant : ligne `tenants` avec `external_id` = UUID `public.tenants` LOCINTER.TP ; ID Prisma fixe `tenant_locintertp_ai` dans la migration.
- Identité : **pas de table utilisateurs locale**. Les routes IA résolvent l’identité depuis Supabase (`auth.users` + `public.memberships`/permissions) et mappent le rôle vers `ai_platform.Role` (voir `@locintertp/auth`).

## Monorepo (site public + console admin)

Le dépôt contient :

- **Site public (clients)** : `apps/client` (`@locintertp/client`, `npm run dev:client`, port **3000**).
- **Console opérations (équipe)** : `apps/admin` (`@locintertp/admin`, `npm run dev:admin`, port **3001**).
- **Code partagé** : `packages/*` (db, ai, auth, ui, shared, config).

À la racine : `npm run dev` lance **Turbo** (client + admin en parallèle). Les deux applications partagent la même base Supabase et les mêmes variables `NEXT_PUBLIC_SUPABASE_*` ; la console utilise en plus les mêmes secrets serveur (`ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) pour la persistance mémoire et les journaux.

## Environnement local (développement)

1. `npm install` (à la racine — installe aussi les workspaces).
2. Copier `.env.example` → **`.env.local` dans `apps/client/`** (et symétriquement pour l’admin) et renseigner au minimum :
   - `NEXT_PUBLIC_SITE_URL` (ex. `http://localhost:3000` pour le client)
   - `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY` si base utilisée
   - `ANTHROPIC_API_KEY` pour l’assistant chat + devis IA (`/dashboard/pro`)
3. Pour la console admin : copier le même `.env.local` dans **`apps/admin/.env.local`**, et définir `NEXT_PUBLIC_SITE_URL=http://localhost:3001` pour cette app (callbacks OAuth / liens absolus).
4. Appliquer les migrations Supabase du dossier `supabase/migrations/` (y compris `assistant_chat_logs`, `20260420000013_ops_crm_ai_memory`).
5. `npm run dev` — client + admin (Turbo) ; ou `npm run dev:client` / `npm run dev:admin` séparément.
6. Fumée site : `/`, `/catalogue`, widget assistant, `/contact`, `/outils/assistant-contextuel`.
7. Fumée console : `http://localhost:3001/login` avec un compte **admin** ou **membre tenant** LOCINTER.TP (`owner` / `admin` / `staff`).

## Production (Vercel)

Créer **deux projets Vercel** distincts (même dépôt Git) :

1. **Projet « site public »**  
   - **Root Directory** : **`apps/client`** (monorepo : laisser la racine Git = repo, activer *Include files outside the root* si nécessaire pour `packages/`).  
   - Install : `npm install` à la racine du monorepo (répertoire où se trouve `package.json` racine).  
   - Build : `cd ../.. && npm run build:client` depuis `apps/client`, ou depuis la racine du repo : `npm run build:client`.  
   - `NEXT_PUBLIC_SITE_URL` = URL canonique du site client (ex. `https://client.locintertp.com`).

2. **Projet « console admin »**  
   - **Root Directory** : **`apps/admin`**.  
   - Même logique d’installation monorepo qu’au point 1.  
   - Build : `npm run build:admin` depuis la racine du repo.  
   - `NEXT_PUBLIC_SITE_URL` = URL de la console (ex. `https://admin.locintertp.com` ou un projet `*.vercel.app` dédié).  
   - Ajouter dans Supabase Auth les URL de redirection : `https://<ops-domaine>/auth/callback`.

Variables communes : `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, Stripe côté site public.

La console doit rester **non indexée** (déjà `robots: noindex` côté metadata) et idéalement protégée par **réseau** (VPN / IP allowlist) en complément de l’auth — à configurer sur votre hébergeur / Vercel / pare-feu.

Stripe : webhook `https://<domaine-public>/api/stripe/webhook` ; Supabase : redirects pour **les deux** URL (site + console).

## Assistant IA

- Sans `ANTHROPIC_API_KEY`, l’API `/api/ai/chat` répond **503** ; l’UI affiche un message de repli vers Contact.
- Garde-fous serveur : `apps/client/src/lib/ai/assistant-guardrails.ts` ; outils : `apps/client/src/lib/ai/assistant-tools.ts`.

## Logo & marque

- Logo principal : `public/brand/logo-locintertp-direct.svg` (palette LOCINTER.TP).
- Icône navigateur / PWA : générée depuis `src/app/icon.svg` via `npm run prebuild`.
