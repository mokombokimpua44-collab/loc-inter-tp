# Packages partagés (`@locintertp/*`)

Consommés par `apps/client` et/ou `apps/admin` via les dépendances workspace (`"*"` dans chaque `package.json`).

| Package | Contenu typique |
|---------|-------------------|
| `@locintertp/auth` | Constantes / helpers rôles & permissions (alignés DB à l’étape 2) |
| `@locintertp/config` | Configuration partagée |
| `@locintertp/db` | Client Prisma, schémas |
| `@locintertp/ai` | Assistant, outils, prompts |
| `@locintertp/shared` | Utilitaires, types |
| `@locintertp/ui` | Styles / primitives (`cn`, etc.) |

Ajouter un package : dossier sous `packages/<nom>/`, `package.json` avec `"name": "@locintertp/<nom>"`, puis `npm install` à la racine pour lier les workspaces.
