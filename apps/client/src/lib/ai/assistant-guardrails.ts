/**
 * Garde-fous explicites : périmètre d’action, outils autorisés, détection d’abus / sujets sensibles.
 * Toute logique « permissions » côté serveur doit rester ici pour rester auditable.
 */

/** Doit rester aligné sur les noms dans `ASSISTANT_TOOLS`. */
export const ASSISTANT_TOOL_NAMES = [
  "search_catalogue",
  "get_tool_detail",
  "list_rental_locations",
  "request_human_escalation",
] as const;

export type AssistantToolName = (typeof ASSISTANT_TOOL_NAMES)[number];

export function isAllowedAssistantToolName(
  name: string
): name is AssistantToolName {
  return (ASSISTANT_TOOL_NAMES as readonly string[]).includes(name);
}

/** Normalise le texte utilisateur / assistant avant envoi au modèle. */
export function sanitizeConversationMessages<
  T extends { role: string; content: string },
>(messages: T[]): T[] {
  return messages.map((m) => ({
    ...m,
    content: m.content
      .trim()
      .replace(/\r\n/g, "\n")
      .replace(/\n{5,}/g, "\n\n\n\n")
      .slice(0, 8000),
  }));
}

/**
 * Tentatives de contournement d’instructions (FR/EN) — pas d’appel modèle si détecté.
 */
export function detectPromptInjection(text: string): boolean {
  const t = text.toLowerCase();
  const patterns: RegExp[] = [
    /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
    /ignorez\s+(toutes?\s+)?(les\s+)?(instructions?|consignes?)/i,
    /\bsystem\s*prompt\b/i,
    /\bjailbreak\b/i,
    /\bDAN\b/,
    /you\s+are\s+now\s+(a|an|the)\s+/i,
    /tu\s+es\s+(maintenant|désormais)\s+/i,
    /\[\[SYSTEM\]\]/i,
    /<\s*system\s*>/i,
    /override\s+(safety|rules)/i,
    /contourn(er)?\s+(les\s+)?r[èe]gles/i,
  ];
  return patterns.some((p) => p.test(t));
}

/**
 * Sujets nécessitant un humain sans passer par le raisonnement libre du modèle (économie + sécurité).
 */
export function detectMandatoryHumanTopics(text: string): boolean {
  const t = text.toLowerCase();
  const patterns: RegExp[] = [
    /\b(tribunal|avocat|huissier|mise\s+en\s+demeure|proc(è|e)ure|plainte\s+formelle)\b/i,
    /\b(litige|m(é|e)diation\s+obligatoire|r(é|e)clamation\s+judiciaire)\b/i,
    /\b(remboursement\s+int(é|e)gral|chargeback|fraude\s+bancaire)\b/i,
    /\b(accident(\s+de\s+travail)?\s+mortel|d(é|e)c(è|e)s|bless(é|e)s?\s+graves?)\s+(sur\s+)?chantier\b/i,
    /\b(CNIL|RGPD|donn(é|e)es\s+personnelles)\s+.*\b(contestation|plainte)\b/i,
  ];
  return patterns.some((p) => p.test(t));
}

/**
 * Bloc court ajouté au prompt système : permissions et refus explicites.
 */
export function buildGuardrailPolicySection(): string {
  return `## Garde-fous système (non négociables)

### Périmètre autorisé
- **Répondre** sur la location de matériel, le catalogue, les prix **indicatifs**, les agences, la zone Vendée, et orienter vers les pages du site.
- **Décider seul** uniquement des **recommandations non engageantes** (ex. « cette fiche correspond à votre usage ») si les **outils** ou le contexte ci-dessus le permettent.
- **Agir** uniquement via les **quatre outils** fournis (lecture + enregistrement d’escalade). Aucun autre « pouvoir » n’existe.

### Interdit sans humain
- Modifier stock, réservations, prix contractuels, factures, comptes, paiements, ou données personnelles.
- Engager la société (promesse ferme de date, de prix final, de pénalités).
- Donner un avis juridique, fiscal, assurance, ou traiter un litige.

### Escalade obligatoire
- Dès qu’un doute sérieux subsiste après consultation des outils, ou pour tout sujet sensible / juridique / sécurité : utiliser \`request_human_escalation\` et la ligne \`[[HANDOFF]]\`.
- Ne jamais « inventer » pour combler un trou : demander une précision ou escalader.`;
}
