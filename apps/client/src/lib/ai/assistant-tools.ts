import type { Tool } from "@anthropic-ai/sdk/resources/messages/messages";
import { ASSISTANT_TOOL_NAMES } from "@/lib/ai/assistant-guardrails";
import { formatEUR } from "@/lib/constants";
import { listAgencies } from "@/lib/data/agencies";
import { getToolBySlug, listTools } from "@/lib/data/tools";
import { z } from "zod";

export const ASSISTANT_TOOLS: Tool[] = [
  {
    name: "search_catalogue",
    description:
      "Recherche en lecture seule dans le catalogue matériel LOCINTER.TP (titres, prix indicatifs journaliers, disponibilité affichée, agence). À utiliser avant d’affirmer un prix ou une dispo.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Mots-clés : ex. nacelle, mini-pelle, plaque vibrante",
        },
        category: {
          type: "string",
          enum: ["btp", "plomberie", "all"],
          description: "Filtrer par rayon métier ou « all ».",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_tool_detail",
    description:
      "Récupère la fiche détaillée d’un matériel par son slug d’URL (ex. nacelle-12m-haulotte). Utilise après search_catalogue ou si l’utilisateur donne un nom précis.",
    input_schema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Slug unique de la fiche catalogue" },
      },
      required: ["slug"],
    },
  },
  {
    name: "list_rental_locations",
    description:
      "Liste les agences / points de retrait et adresses (lecture seule). Pour questions sur où retirer le matériel.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "request_human_escalation",
    description:
      "À appeler lorsque la confiance est faible, la demande sensible (paiement, litige, sécurité, juridique) ou hors périmètre. Enregistre la demande d’escalade ; la réponse finale doit inclure la ligne [[HANDOFF]] comme défini au prompt système.",
    input_schema: {
      type: "object",
      properties: {
        reason: {
          type: "string",
          description: "Motif court, factuel (sans données personnelles inutiles).",
        },
        category: {
          type: "string",
          enum: [
            "low_confidence",
            "payment_or_contract",
            "legal_or_insurance",
            "safety_or_urgency",
            "complaint",
            "other_sensitive",
          ],
          description: "Type de sensibilité.",
        },
      },
      required: ["reason", "category"],
    },
  },
];

const SearchSchema = z.object({
  query: z.string().min(1).max(200),
  category: z.enum(["btp", "plomberie", "all"]).optional(),
});

const DetailSchema = z.object({
  slug: z.string().min(1).max(120),
});

const EscalationSchema = z.object({
  reason: z.string().min(3).max(500),
  category: z.enum([
    "low_confidence",
    "payment_or_contract",
    "legal_or_insurance",
    "safety_or_urgency",
    "complaint",
    "other_sensitive",
  ]),
});

function stockFr(s: string): string {
  switch (s) {
    case "available":
      return "disponible";
    case "limited":
      return "limité";
    case "unavailable":
      return "indisponible";
    default:
      return s;
  }
}

export type ToolTraceEntry = { tool: string; summary: string };

export async function runAssistantTool(params: {
  name: string;
  input: unknown;
  tenantId: string;
}): Promise<{ resultJson: string; traceSummary: string }> {
  const { name, input, tenantId } = params;

  try {
    switch (name) {
      case "search_catalogue": {
        const p = SearchSchema.parse(input);
        const cat =
          p.category === "btp" || p.category === "plomberie" ? p.category : undefined;
        const tools = await listTools({
          q: p.query,
          category: cat,
          limit: 15,
          offset: 0,
        });
        const rows = tools.map((t) => ({
          slug: t.slug,
          title: t.title,
          price_per_day: formatEUR(t.price_per_day_cents),
          category: t.category,
          stock: stockFr(t.stock_status),
          agency: t.agencies?.nom ?? null,
        }));
        const traceSummary = `${rows.length} fiche(s) pour « ${p.query} »`;
        return {
          resultJson: JSON.stringify({ ok: true, count: rows.length, items: rows }),
          traceSummary,
        };
      }
      case "get_tool_detail": {
        const p = DetailSchema.parse(input);
        const t = await getToolBySlug(p.slug);
        if (!t) {
          return {
            resultJson: JSON.stringify({
              ok: false,
              error: "Fiche introuvable pour ce slug.",
            }),
            traceSummary: `fiche ${p.slug} : introuvable`,
          };
        }
        const detail = {
          slug: t.slug,
          title: t.title,
          description: t.description,
          price_per_day: formatEUR(t.price_per_day_cents),
          category: t.category,
          subcategory: t.subcategory,
          stock: stockFr(t.stock_status),
          specs: t.specs,
          agency: t.agencies
            ? { nom: t.agencies.nom, adresse: t.agencies.adresse }
            : null,
        };
        return {
          resultJson: JSON.stringify({ ok: true, tool: detail }),
          traceSummary: `fiche ${t.title}`,
        };
      }
      case "list_rental_locations": {
        const agencies = await listAgencies();
        const list = agencies.map((a) => ({
          nom: a.nom,
          adresse: a.adresse,
          zone_km: a.zone_km,
        }));
        return {
          resultJson: JSON.stringify({ ok: true, agencies: list }),
          traceSummary: `${list.length} agence(s)`,
        };
      }
      case "request_human_escalation": {
        const p = EscalationSchema.parse(input);
        return {
          resultJson: JSON.stringify({
            ok: true,
            status: "escalation_logged",
            tenant_id: tenantId,
            instruction:
              "Rédige une réponse courte et rassurante, puis termine par une ligne contenant uniquement [[HANDOFF]] comme défini dans les instructions système.",
            reason_category: p.category,
          }),
          traceSummary: `escalade (${p.category})`,
        };
      }
      default:
        return {
          resultJson: JSON.stringify({ ok: false, error: "Outil inconnu." }),
          traceSummary: `inconnu:${name}`,
        };
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur outil";
    return {
      resultJson: JSON.stringify({ ok: false, error: msg }),
      traceSummary: `erreur ${name}`,
    };
  }
}

if (process.env.NODE_ENV !== "production") {
  const declared = new Set(ASSISTANT_TOOLS.map((t) => t.name));
  for (const n of ASSISTANT_TOOL_NAMES) {
    if (!declared.has(n)) {
      throw new Error(`assistant-tools: registre incohérent — manque ${n}`);
    }
  }
  if (declared.size !== ASSISTANT_TOOL_NAMES.length) {
    throw new Error(
      "assistant-tools: ASSISTANT_TOOLS contient un nom hors liste garde-fous"
    );
  }
}
