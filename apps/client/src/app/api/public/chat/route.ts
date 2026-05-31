import { runChatTurn } from "@locintertp/ai";
import { Channel, Role, tryGetPrisma } from "@locintertp/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import { chatRateLimit, getRequesterKey } from "@/lib/ai/chat-rate-limit";
import {
  allowPublicChatDemo,
  publicChatDemoResponse,
} from "@/lib/ai/public-chat-demo-response";
import { listTools } from "@/lib/data/tools";
import { resolvePublicChatContext } from "@/lib/platform/resolve-public-chat";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Filtres catalogue alignés sur la barre de recherche / `catalogue/page.tsx`. */
const CatalogueFilters = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    ville: z.string().trim().min(1).max(120).optional(),
    category: z.enum(["btp", "plomberie"]).optional(),
    start: z.string().trim().min(1).max(40).optional(),
    end: z.string().trim().min(1).max(40).optional(),
  })
  .partial();

const Body = z.object({
  conversationId: z.string().min(1).optional(),
  message: z.string().min(1).max(16_000),
  /** Contexte UI (page, préférences) — jamais utilisé comme tenant */
  context: z.record(z.string(), z.unknown()).optional(),
});

type CatalogueSnapshotItem = {
  slug: string;
  title: string;
  price_per_day_cents: number;
  stock_status: "available" | "limited" | "unavailable";
  category: string;
};

async function buildCatalogueSnapshot(
  rawFilters: unknown
): Promise<{ snapshot: CatalogueSnapshotItem[]; filters: z.infer<typeof CatalogueFilters> } | null> {
  if (!rawFilters || typeof rawFilters !== "object") return null;
  const parsed = CatalogueFilters.safeParse(rawFilters);
  if (!parsed.success) return null;

  const filters = parsed.data;
  const hasAny =
    Boolean(filters.q) ||
    Boolean(filters.ville) ||
    Boolean(filters.category) ||
    Boolean(filters.start) ||
    Boolean(filters.end);
  if (!hasAny) return null;

  try {
    const tools = await listTools({
      q: filters.q,
      ville: filters.ville,
      category: filters.category,
      limit: 12,
      offset: 0,
    });
    const snapshot: CatalogueSnapshotItem[] = tools.map((t) => ({
      slug: t.slug,
      title: t.title,
      price_per_day_cents: t.price_per_day_cents,
      stock_status: t.stock_status,
      category: String(t.category),
    }));
    return { snapshot, filters };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const requesterKey = getRequesterKey(req);
  const limited = chatRateLimit(`public_chat:${requesterKey}`, 30, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      {
        success: false,
        error: "Trop de requêtes. Réessayez dans un instant.",
        retryAfterSec: limited.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec ?? 30) } }
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Corps invalide." }, { status: 400 });
  }

  const prisma = tryGetPrisma();
  const resolution = await resolvePublicChatContext();

  if (allowPublicChatDemo() && (!prisma || !resolution)) {
    return publicChatDemoResponse({
      conversationId: parsed.data.conversationId,
      message: parsed.data.message,
    });
  }

  if (!prisma) {
    return NextResponse.json(
      { success: false, error: "Plateforme IA indisponible (DATABASE_URL)." },
      { status: 503 }
    );
  }

  if (!resolution) {
    return NextResponse.json(
      { success: false, error: "Tenant introuvable (configuration Prisma)." },
      { status: 503 }
    );
  }

  const tenantId = resolution.prismaTenantId;
  const clientId = resolution.prismaClientId;
  const anonId = `anon:${requesterKey}`;

  // Source de vérité : on recalcule la liste catalogue avec les filtres URL,
  // jamais une liste fournie par le client (anti-tromperie prix/stock).
  const incomingContext = parsed.data.context ?? {};
  const catalogue = await buildCatalogueSnapshot(
    (incomingContext as Record<string, unknown>).catalogueFilters
  );

  const uiContext: Record<string, unknown> = {
    ...incomingContext,
    source: "public_chat",
    ...(catalogue
      ? {
          catalogueFiltersResolved: true,
          catalogueFilters: catalogue.filters,
          catalogueSnapshot: catalogue.snapshot,
        }
      : {}),
  };

  const systemPreamble = [
    "Tu es l’assistant commercial LOCINTER.TP (location matériel BTP / Vendée).",
    "Réponds en français, ton professionnel et clair.",
    "Pas d’invention de prix : utilise le contexte ou propose le catalogue / un conseiller.",
    "Aucune fuite inter-tenants/inter-clients: tu ne dois utiliser que la mémoire fournie.",
  ];
  if (catalogue) {
    systemPreamble.push(
      "Quand `catalogueSnapshot` est présent dans le contexte interface, appuie-toi dessus pour les prix et la disponibilité (slug, titre, price_per_day_cents, stock_status). N’invente aucun article hors de cette liste."
    );
  }

  const out = await runChatTurn({
    prisma,
    ctx: {
      tenantId,
      publicTenantId: resolution.slug,
      userId: resolution.supabaseUserId ?? anonId,
      role: Role.client_user,
      permissionCodes: [],
    },
    conversationId: parsed.data.conversationId ?? null,
    channel: Channel.client,
    clientId,
    userMessage: parsed.data.message,
    uiContext,
    systemPreamble,
    temperature: 0.25,
  });

  return NextResponse.json({
    success: true,
    traceId: out.traceId,
    conversationId: out.conversationId,
    clientId,
    reply: out.reply,
    memory: out.memory,
    summarization: out.summarization,
  });
}
