<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Remotion — zone interdite (LOC INTER TP)

Ne **pas** modifier les compositions sous `apps/client/src/remotion/compositions/` ni la logique d’orchestration dans `apps/client/src/remotion/Root.tsx`, sauf demande explicite de correction de bug bloquant.

**Modifications autorisées** : le wrapper Player dans `apps/client/src/components/remotion/locintertp-remotion-hero.tsx`, et la **mise en page** du hero côté pages (ex. `apps/client/src/components/vendee/landing-regional.tsx`). Micro-interactions (hover, focus, transitions) autour de ces wrappers uniquement — jamais en remplacement du rendu Remotion.
