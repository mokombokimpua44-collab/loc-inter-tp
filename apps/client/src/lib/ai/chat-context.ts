import { formatEUR } from "@/lib/constants";
import { listAgencies } from "@/lib/data/agencies";
import { listTools } from "@/lib/data/tools";
import { getSiteUrl } from "@/lib/site-url";
import { buildVendeeContextForTenant } from "@/lib/vendee/build-context";
import {
  VENDEE_DEPARTMENT_NAME,
  VENDEE_HUB_CITY,
  VENDEE_REGION_NAME,
} from "@/lib/vendee/constants";
import {
  getContactEmailDisplay,
  VENDEE_PHONE_DISPLAY,
} from "@/lib/vendee/contact-info";

function stockFr(s: string): string {
  switch (s) {
    case "available":
      return "disponible";
    case "limited":
      return "stock limité";
    case "unavailable":
      return "indisponible";
    default:
      return s;
  }
}

/**
 * Contexte métier injecté dans le prompt du chatbot (catalogue réel + tarifs + agences).
 */
export async function buildChatBusinessContext(tenantId: string): Promise<string> {
  const [vendeeBlock, tools, agencies] = await Promise.all([
    buildVendeeContextForTenant(tenantId),
    listTools({ limit: 100, offset: 0 }),
    listAgencies(),
  ]);

  const site = getSiteUrl();
  const email = getContactEmailDisplay();

  const catalogueLines = tools.map((t) => {
    const price = formatEUR(t.price_per_day_cents);
    const ag = t.agencies?.nom ?? VENDEE_HUB_CITY;
    return `- **${t.title}** (slug \`${t.slug}\`) — ${price}/jour — catégorie ${t.category}${t.subcategory ? ` / ${t.subcategory}` : ""} — ${stockFr(t.stock_status)} — base : ${ag}`;
  });

  const agencyLines = agencies.map(
    (a) => `- ${a.nom} — ${a.adresse} (rayon ~${a.zone_km} km)`
  );

  return [
    `## Entreprise`,
    `Marque : **LOCINTER.TP** — location de matériel BTP et outillage pro.`,
    `Zone : **${VENDEE_DEPARTMENT_NAME}** (${VENDEE_REGION_NAME}), hub principal **${VENDEE_HUB_CITY}**.`,
    `Téléphone affiché : ${VENDEE_PHONE_DISPLAY} — Email contact : ${email}`,
    `Site public : ${site} — Catalogue : ${site}/catalogue — Contact : ${site}/contact`,
    `Espace pro / devis avancé (compte requis) : ${site}/dashboard/pro`,
    ``,
    `## Données tarifaires & géographiques (prioritaires)`,
    vendeeBlock,
    ``,
    `## Agences / points de retrait`,
    agencyLines.length ? agencyLines.join("\n") : `- ${VENDEE_HUB_CITY} (défaut)`,
    ``,
    `## Catalogue matériel (extraits — prix indicatifs journaliers, TTC à confirmer selon devis)`,
    catalogueLines.length
      ? catalogueLines.join("\n")
      : "- (catalogue vide — orienter vers la page catalogue ou un conseiller)",
  ].join("\n");
}
