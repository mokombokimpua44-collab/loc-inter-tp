import type { AgentChatResponse } from "@/lib/btp/skeleton-contracts";

import { loadBtpPublicAssistantPrompt } from "./load-prompt";

/** Retrieval RAG factice — à remplacer par embeddings + base documentaire. */
export function mockRetrieveForBtpQuery(query: string): AgentChatResponse["ragChunks"] {
  const q = query.trim().toLowerCase();
  const base = [
    {
      id: "chunk-catalogue",
      score: 0.91,
      text: "Le catalogue LOC INTER TP couvre nacelles, mini-pelles, bennes et compactage en Vendée.",
    },
    {
      id: "chunk-reservation",
      score: 0.84,
      text: "Les réservations passent par fiche matériel, créneaux et acompte sécurisé (Stripe en production).",
    },
    {
      id: "chunk-ao",
      score: 0.72,
      text: "Les appels d’offres publics mockés sont listés dans le schéma `btp_skeleton.public_tenders`.",
    },
  ];
  if (q.includes("api") || q.includes("intégr")) {
    base.unshift({
      id: "chunk-dev",
      score: 0.88,
      text: "Les stubs `/api/search`, `/api/reserve` et `/api/payments` valident les corps et renvoient des exemples JSON.",
    });
  }
  return base.slice(0, 4);
}

export function buildMockAssistantReply(query: string): string {
  void loadBtpPublicAssistantPrompt();
  const chunks = mockRetrieveForBtpQuery(query);
  const titles = chunks.map((c) => c.text.split(".")[0]).join(" · ");
  return `Réponse squelette (sans modèle distant) : extraits pertinents — ${titles}. Reformulez votre besoin (matériel, ville, dates) pour un scénario complet.`;
}
