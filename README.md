# LOCINTER.TP — monorepo

Monorepo **npm workspaces** + **Turbo** : application **publique** (client) et **console interne** (admin) séparées, packages partagés, base Supabase versionnée.

## Arborescence

```
.
├── apps/
│   ├── client/          # Site public Next.js — @locintertp/client (port 3000)
│   └── admin/           # Console interne Next.js — @locintertp/admin (port 3001)
├── packages/
│   ├── auth/            # Rôles & permissions (types / helpers partagés)
│   ├── config/          # Configuration partagée
│   ├── db/              # Prisma (ex. ai_platform)
│   ├── ai/              # Pipeline IA, mémoire, actions
│   ├── shared/          # Utilitaires & types communs
│   └── ui/              # Primitives UI (ex. cn)
├── scripts/             # Scripts racine (release, PWA, export marque…)
├── supabase/
│   └── migrations/      # SQL Supabase (public, RLS, triggers auth)
├── package.json
├── turbo.json
└── .env.example
```

| Application | Package | Port dev | Rôle |
|-------------|---------|----------|------|
| Public | `@locintertp/client` | **3000** | Catalogue, réservations, comptes clients |
| Interne | `@locintertp/admin` | **3001** | Opérations, IA console, back-office |

## Prérequis

- **Node.js 20+** (voir `.nvmrc`)
- `npm install` à la racine

## Scripts racine

| Commande | Description |
|----------|-------------|
| `npm run dev` | Turbo : tous les workspaces avec tâche `dev` |
| `npm run dev:client` | Client seul |
| `npm run dev:admin` | Admin seul |
| `npm run build` | Build Turbo |
| `npm run build:client` / `build:admin` | Build ciblé |
| `npm run start` | Prod — client (port 3000) |
| `npm run start:admin` | Prod — admin (port 3001) |
| `npm run lint` | ESLint sur les workspaces |
| `npm run typecheck` | `tsc --noEmit` client + admin |
| `npm run test:all` | Tests packages configurés |
| `npm run release` | Validation release (`scripts/release-validation.mjs`) |

## Roadmap

1. **Fondations** (ce dépôt) : structure, deux apps Next, packages, migrations SQL, scripts.
2. **Auth + base + rôles** (implémenté) :
   - **Supabase** : `auth.users`, `public.profiles`, `tenants`, `memberships`, `roles`, `permissions`, RLS, RPC `effective_permissions_for_user`.
   - **Prisma** (`ai_platform`) : données métier (clients, projets, conversations, mémoire, devis, factures, tâches, documents, audit) — **sans** table utilisateurs locaux ; l’identité est `auth.users.id`.
   - **Contexte requête** : `resolveRequestContext` (`@locintertp/auth`) + `resolvePlatformContext` (apps) pour résoudre qui / tenant / rôle IA / permissions.
   - **Isolation** : client public (port 3000) vs console admin (3001), contrôles serveur obligatoires.

## Base de données

- **Supabase** : migrations dans `supabase/migrations/` (voir `supabase/README.md`).
- **Prisma** : `DATABASE_URL` → `packages/db` si utilisé pour des schémas applicatifs.

Voir **`DEPLOYMENT.md`** pour Vercel et variables d’environnement.

## Emplacement disque recommandé (Windows)

Conserver le dépôt sous **`D:\`** (ex. jonction vers ce dossier depuis `D:\LOC-INTER-TP\source`).
