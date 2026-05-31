# PROMPT LOC INTER BTP

## Instruction initiale à donner à Cursor

Lis le fichier `PROMPT_LOC_INTER_BTP.md` et suis les instructions step by step. Commence par le step 1: Prisma schema + data model.

Avant de coder, confirme que tu comprends les contraintes :

1. Ne rien casser.
2. Garder tout le Remotion 2D existant intact.
3. Préserver toutes les récentes features déjà validées.
4. Travailler par petits changements incrémentaux, réversibles et vérifiés.
5. Toujours intégrer avec le codebase existant au lieu de réécrire de grandes parties.

---

## Mission

Tu travailles sur le projet existant **Loc Inter BTP**.

Le projet doit devenir :

**Loc Inter BTP — la marketplace du BTP, le Doctolib du BTP, le nouvel écosystème national indispensable pour performer dans la construction en France.**

Ce n'est pas un MVP jetable. C'est une plateforme B2B ambitieuse, nationale, modulaire et production-ready.

Tu dois concevoir et implémenter uniquement ce qui peut réellement être livré en code, architecture, modèles de données, API, composants et prompt templates. Pas de promesses marketing abstraites, pas de juridique, pas de ventes terrain.

---

## Contraintes critiques

### Ne rien casser

- Tu MUST NOT break what already works.
- Tu MUST preserve ALL recent changes and key features.
- Tu MUST NOT delete or refactor large parts of the code just to clean up.
- Tu MUST prefer small, incremental, reversible changes.
- Si une amélioration présente un risque, garde l'existant et ajoute du code à côté, derrière un nouveau composant, un mock, un feature flag ou une route dédiée.
- Si un fichier existant fonctionne déjà, ne le remplace pas sans preuve qu'il faut le faire.

### Remotion 2D — CRITIQUE

Les animations 2D Remotion existent déjà et fonctionnent parfaitement.

Règles absolues :

- Ne touche jamais aux compositions Remotion existantes.
- Ne remplace jamais les animations Remotion existantes.
- Ne refactorise pas le code Remotion pour "faire plus propre".
- Garde TOUT le Remotion 2D existant intact à 100%.
- Si tu ajoutes des animations, elles doivent compléter l'existant, pas le remplacer.
- Améliore uniquement les micro-interactions autour :
  - hover/focus states sur boutons et cards,
  - transitions fluides entre vues,
  - loading states élégants,
  - Framer Motion pour les cards uniquement si ça n'entre pas en conflit avec l'existant,
  - smooth hovers et focus states.

Référence plan existant :

- `apps/client/src/remotion/compositions/` est zone interdite sauf bug bloquant explicitement demandé.
- `apps/client/src/remotion/Root.tsx` est zone interdite sauf bug bloquant explicitement demandé.
- Les wrappers UI autour du Player peuvent être améliorés avec prudence.

---

## Direction artistique

Objectif : faire de Loc Inter BTP **la plus belle application BTP jamais conçue**, avec une esthétique premium, moderne, professionnelle et terrain.

### Couleurs

- Bleu principal : `#1E40AF`
- Orange accent : `#F59E0B`
- Gris neutre : `#374151`
- Blanc : `#FFFFFF`
- Fond gradient : bleu principal vers bleu clair

### Usage visuel

- Bleu = confiance, sérieux, plateforme nationale, fiabilité B2B.
- Orange = énergie, action, réservation, chantier, CTA.
- Gris neutre = modernité, lisibilité, tableaux de bord.
- Blanc = respiration, clarté, lisibilité professionnelle.

### UI attendue

- Dégradés premium mais lisibles.
- Cards BTP avec profondeur subtile.
- Hover/focus states propres.
- Loading states élégants.
- Chatbot marketplace conversation-first.
- Header clair : `Loc Inter TP — Location Matériel BTP`.
- Navigation propre : Catalogue, Services, Contact, BTP, Plomberie, Console, téléphone.
- Design robuste mobile + desktop.

---

## Stack cible

Adapte-toi au codebase existant.

Hypothèses de stack :

- Web frontend : Next.js App Router + React + Tailwind CSS + shadcn/ui.
- Mobile app : React Native + Expo.
- Backend : Node.js, routes API modulaires ou backend séparé.
- Database : PostgreSQL + Prisma.
- Auth : Supabase/Auth/JWT/OAuth selon existant.
- Payments : Stripe Connect, extensible SEPA/virement B2B.
- Hosting : Vercel pour le web, backend Node sur Render/Railway/Fly ou équivalent.

Règle monorepo :

- Le frontend Next vit sous `apps/client`.
- Ne crée pas de nouvel arbre Next `src/` à la racine.
- Respecte les packages existants (`packages/db`, `packages/ai`, etc.) si présents.

---

## Scope global à couvrir

Le système doit couvrir :

- Projets publics et privés.
- Entreprises BTP.
- Loueurs et équipements.
- Annonces de location.
- Appels d'offres / marchés publics.
- Travaux privés / missions de niche.
- Chat multi-agent.
- RAG sur documents BTP.
- Stripe Connect marketplace.
- Virements/SEPA B2B conceptuels pour gros montants.
- Facturation plateforme + vendeurs.
- Commissions flexibles.
- Dashboards :
  - entreprise BTP,
  - conducteur de travaux,
  - loueur,
  - promoteur / développeur immobilier.
- Gestion de chantier :
  - planning,
  - suivi avancement,
  - prédiction retards,
  - réserves / punch list,
  - rapports fin de phase / fin de projet.
- Réputation :
  - avis,
  - scoring,
  - badges,
  - graphe social BTP.
- Admin :
  - utilisateurs,
  - entreprises,
  - listings,
  - réservations,
  - paiements,
  - modération,
  - audit logs.

---

## Utilisateurs et rôles

Modélise au minimum :

- Professionnels BTP :
  - entreprises générales,
  - sous-traitants,
  - artisans,
  - indépendants.
- Loueurs :
  - grues,
  - nacelles,
  - pelles,
  - bennes,
  - containers,
  - équipements de chantier.
- Organisations liées à la construction :
  - promoteurs,
  - agences immobilières,
  - institutions publiques,
  - structures qui construisent ou gèrent bâtiments/infrastructures.

Chaque utilisateur et chaque entreprise doit avoir :

- Profil structuré :
  - SIRET,
  - activité,
  - métiers,
  - zones,
  - certifications,
  - assurance,
  - parc matériel.
- Historique :
  - projets,
  - réservations,
  - réponses à AO,
  - avis,
  - paiements.

---

## Step 1 — Prisma schema + data model

Commence par ce step.

Objectif :

1. Lire le schéma Prisma existant.
2. Comprendre les modèles déjà présents.
3. Proposer puis implémenter une extension BTP complète, sans casser l'existant.
4. Ajouter les descriptions des entités dans un fichier documentation si utile.
5. Garder les migrations réversibles et vérifiables.

Inclure au minimum :

- `User`
- `Company`
- `EquipmentFleet`
- `RentalListing`
- `PublicTender`
- `PrivateProject`
- `NicheJob`
- `Project` / `Chantier`
- `ProjectLot`
- `ProjectPhase`
- `Chat`
- `Message`
- `ReservationRequest`
- `Booking`
- `Bid`
- `Review`
- `AchievementBadge`
- `CompanyBadge`
- `Reserve` / `PunchListItem`
- `PaymentOrder`
- `CommissionRule`
- `Invoice`
- `AuditLog`
- `Document`
- `DocumentChunk`
- `AiRun`
- `CompanyFollow`

Champs importants :

- `company.siret`
- `company.activity`
- `company.trades`
- `company.zones`
- `company.certifications`
- `company.insurance`
- `company.stripeConnectAccountId`
- `rentalListing.dailyRate`
- `rentalListing.availabilityCalendar`
- `project.status`
- `project.startDate`
- `project.endDate`
- `project.progressPercent`
- `booking.grossAmount`
- `booking.platformFee`
- `booking.sellerAmount`
- `booking.paymentStatus`
- `auditLog.actorId`
- `auditLog.entityType`
- `auditLog.entityId`
- `auditLog.action`

Sortie attendue :

- Prisma schema complet ou patch ciblé.
- Descriptions courtes des entités.
- Relations clés expliquées.
- Notes de migration.
- Commandes de validation.

---

## Step 2 — Architecture multi-agent + API specs

Définis l'architecture chatbot marketplace.

Agents à prévoir :

- Search & Discovery Agent
  - Recherche dans `RentalListing`, `PublicTender`, `PrivateProject`, `NicheJob`.
  - Filtres : type, ville, zone, métier, prix, disponibilité, réputation.
- Sourcing Agent
  - Trouve proactivement des opportunités selon profil/historique.
- Reservation & Contract Agent
  - Guide réservation, dates, prix, contrat, signatures conceptuelles.
- Communication Agent
  - Relie les messages à un projet, listing, AO ou réservation.
- Data & Registry Agent
  - Nettoie et structure entreprises, équipements, certifications, zones.
- Traceability & Analytics Agent
  - Suit qui travaille où, quel matériel sur quel chantier, quelles dates.

Architecture attendue :

- Conversation-first UI.
- Context model :
  - `conversationId`,
  - `userId`,
  - `companyId`,
  - `boundEntityType`,
  - `boundEntityId`,
  - `messages`,
  - `agentRuns`.
- Agents communiquent via events internes ou appels HTTP internes.
- Chaque action importante crée un `AuditLog`.

API specs minimales :

```http
GET /api/search?q=grue+bordeaux&type=equipment
GET /api/search?q=travaux+publics+nantes&type=public
POST /api/reserve
POST /api/bid
POST /api/agent/chat
```

Inclure exemples JSON request/response.

---

## Step 3 — Composants React + React Native

Créer ou proposer des composants sans casser les composants existants.

Web Next.js :

- Chat component :
  - messages,
  - cards,
  - boutons `[Appeler] [Écrire] [Réserver]`,
  - appels API.
- Listing/project cards :
  - équipement,
  - AO public,
  - projet privé,
  - mission niche.
- Dashboards :
  - entreprise BTP,
  - conducteur de travaux,
  - loueur,
  - promoteur.

React Native / Expo :

- Chat mobile équivalent.
- Cards mobile.
- Actions tactiles lisibles.

Animations autorisées :

- Framer Motion pour cards si déjà compatible.
- Hovers/focus Tailwind.
- Loading skeletons.
- Transitions entre vues.

Animations interdites :

- Modifier ou remplacer Remotion.
- Déplacer les compositions Remotion.
- Casser les wrappers existants.

---

## Step 4 — Paiements Stripe Connect

Implémente un squelette Stripe Connect.

Data model :

- `Company.stripeConnectAccountId`
- `CommissionRule`
- `PaymentOrder`
- `Booking.grossAmount`
- `Booking.platformFee`
- `Booking.sellerAmount`
- `Booking.paymentStatus`

Routes attendues :

```http
POST /api/payments/connect/onboard
POST /api/payments/checkout/create
POST /api/payments/webhook
GET /api/payments/orders/:id
```

Pseudo-code Stripe :

```ts
const paymentIntent = await stripe.paymentIntents.create({
  amount: grossAmount,
  currency: "eur",
  application_fee_amount: platformFee,
  transfer_data: {
    destination: seller.stripeConnectAccountId,
  },
  metadata: {
    orderId,
    marketplace: "Loc Inter BTP",
  },
});
```

Contraintes :

- Pas de mouvement d'argent réel sans env vars Stripe configurées.
- Si les clés manquent en dev, retourner un mock contrôlé.
- Webhook sécurisé conceptuellement, signature à prévoir.
- Audit log sur changement de statut paiement.

---

## Step 5 — RAG BTP + prompts AI

Créer une structure RAG BTP.

Documents internes :

- DCE
- CCTP
- CCMI
- DPGF
- Devis
- Factures
- Notes chantier
- Réserves
- Rapports fin de phase
- Rapports fin de projet
- Photos / plans / pièces jointes conceptuelles

Collections / metadata :

- `documentId`
- `companyId`
- `projectId`
- `documentType`
- `trade`
- `lot`
- `city`
- `region`
- `amount`
- `deadline`
- `norms`
- `stakeholders`
- `chunkIndex`
- `embeddingModel`

Prompt templates à fournir :

- Planning Agent
- Devis / Estimation Agent
- Chantier-report Agent
- Mail / Communication Agent
- Reserve Analysis Agent
- Reputation Synthesis Agent

Règle de style IA :

L'IA répond comme un professionnel BTP français :

- vocabulaire précis,
- structure claire,
- hypothèses explicites,
- risques chantier,
- actions concrètes,
- pas de blabla marketing.

---

## Step 6 — Admin panel + sécurité

Admin panel :

- Users
- Companies
- Listings
- Reservations
- Bids
- Reviews
- Payments
- Documents
- AI runs
- Moderation
- Audit logs

Sécurité :

- RBAC :
  - super-admin,
  - admin,
  - moderator,
  - btp-user,
  - rental-company,
  - developer,
  - ai-service.
- Logs de toutes les actions sensibles.
- Séparation PII / non-PII.
- Permissions documents par projet et entreprise.
- Pas de `service_role` côté client.
- RLS Supabase si tables exposées.
- Audit log sur :
  - paiement,
  - modification planning,
  - création/suppression réserve,
  - validation entreprise,
  - modération,
  - accès documents sensibles.

---

## Dashboards attendus

### Dashboard entreprise BTP

- CA estimé.
- Projets en cours / terminés.
- Collaborateurs / partenaires.
- Filtres par ville, type, mois.
- Performance projets terminés.

### Dashboard conducteur de travaux

- Planning.
- Avancement.
- Réserves.
- Ressources.
- Actions rapides :
  - créer réserve,
  - changer date prévue,
  - notifier équipe.

### Dashboard loueur

- Parc matériel.
- Disponibilité.
- Locations actives.
- Historique.
- Taux d'utilisation.
- Incidents par équipement.

### Dashboard promoteur

- Vue projets.
- Retards.
- Qualité.
- Coûts.
- Partenaires BTP.

---

## Réputation et réseau BTP

Prévoir :

- Reviews multi-critères :
  - qualité,
  - délais,
  - communication,
  - fiabilité.
- Score global.
- Badges :
  - SIRET vérifié,
  - assurance vérifiée,
  - RGE,
  - pionnier BTP,
  - projets complexes,
  - aucun incident majeur.
- Graphe social :
  - follow entreprises,
  - partenaires,
  - recommandations IA.

---

## Données externes conceptuelles

Ne pas scraper agressivement.

Prévoir des connecteurs conceptuels :

- BOAMP / France Marchés / AO publics.
- Plateformes BTP externes.
- Listings externes liés à une URL source.

Règle :

- Marquer clairement `source = internal | external`.
- Conserver les liens officiels.
- Ne pas dupliquer tout le contenu externe.

---

## Critères de validation

Après chaque step :

1. Expliquer ce qui a été changé.
2. Donner les fichiers modifiés.
3. Lancer les checks pertinents :
   - lint,
   - typecheck,
   - build si nécessaire,
   - `validate:release` si périmètre large.
4. Vérifier que Remotion 2D n'a pas été touché.
5. Donner les étapes de reproduction.

Checks conseillés :

```bash
npm run lint --workspace=@locintertp/client
npm run typecheck --workspace=@locintertp/client
SKIP_IMAGE_HEAD=1 npm run validate:release
```

---

## Référence au plan existant

Le fichier suivant contient déjà un plan squelette 90 % :

```text
.cursor/plans/loc-inter-btp-90-skeleton.plan.md
```

Points importants du plan :

- Ne pas modifier les compositions Remotion.
- Créer les dashboards sous `apps/client`.
- Étendre `packages/db/prisma/schema.prisma`.
- Ajouter routes API stubs :
  - search,
  - reserve,
  - payments,
  - agent/chat.
- Réutiliser ou étendre le chatbot existant sans casser le widget actuel.
- Ajouter Stripe Connect skeleton + RAG prompts.
- Valider avec lint, typecheck, release gate.

---

## Référence paste.txt

`paste.txt` n'a pas été trouvé dans le workspace au moment de la création de ce fichier.

Quand `paste.txt` sera disponible, colle son contenu dans cette section, ou ajoute une référence de ce type :

```md
## Contenu paste.txt

<!--
COLLER ICI LE CONTENU COMPLET DE paste.txt
-->
```

---

## Checklist finale attendue

- Ne casse rien : Remotion 2D + features récentes intactes.
- Schema Prisma complet.
- API specs + exemples JSON.
- Chatbot UI web + mobile.
- Paiements Stripe Connect.
- RAG BTP + prompts AI.
- Dashboards structurés.
- Admin + sécurité.
- Micro-interactions élégantes autour de l'existant.
- Validation runtime et build avant conclusion.
