import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import { fr } from "date-fns/locale";
import { formatEUR } from "@/lib/constants";

function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: Date,
  bEnd: Date
): boolean {
  const as = new Date(aStart);
  const ae = new Date(aEnd);
  return !(ae < bStart || as > bEnd);
}

type ToolRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  subcategory: string | null;
  price_per_day_cents: number;
  stock_status: string;
  owner_id: string | null;
  is_published: boolean;
  availability_start: string | null;
  availability_end: string | null;
};

type BookingRow = {
  tool_id: string;
  start_date: string;
  end_date: string;
  status: string;
};

/**
 * Contexte RAG pour l’agent commercial : matériel, résas, CA, dispo semaine prochaine.
 */
export async function buildCommercialRagContext(params: {
  admin: SupabaseClient;
  tenantId: string;
  userId: string;
}): Promise<string> {
  const { admin, tenantId, userId } = params;
  const today = new Date();
  const nextWeekStart = startOfWeek(addDays(today, 7), { weekStartsOn: 1 });
  const nextWeekEnd = endOfWeek(nextWeekStart, { weekStartsOn: 1 });
  const ninetyDaysAgo = subDays(today, 90);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const { data: toolRows, error: toolsErr } = await admin
    .from("tools")
    .select(
      "id, slug, title, category, subcategory, price_per_day_cents, stock_status, owner_id, is_published, availability_start, availability_end"
    )
    .eq("tenant_id", tenantId);

  if (toolsErr) throw toolsErr;

  const tools = (toolRows ?? []) as ToolRow[];
  const toolById = new Map(tools.map((t) => [t.id, t]));

  const { data: bookingRows } = await admin
    .from("bookings")
    .select("tool_id, start_date, end_date, status")
    .eq("tenant_id", tenantId)
    .in("status", ["confirmed", "pending"]);

  const bookings = (bookingRows ?? []) as BookingRow[];

  const busyNextWeek = new Set<string>();
  for (const b of bookings) {
    if (rangesOverlap(b.start_date, b.end_date, nextWeekStart, nextWeekEnd)) {
      busyNextWeek.add(b.tool_id);
    }
  }

  const categories = [...new Set(tools.map((t) => t.category))].sort();

  const { data: userReservations } = await admin
    .from("reservations")
    .select(
      "id, tool_id, start_date, end_date, status, amount_ttc_cents, created_at, tools (title, slug)"
    )
    .eq("client_id", userId)
    .gte("created_at", ninetyDaysAgo.toISOString())
    .order("created_at", { ascending: false })
    .limit(40);

  const ownedToolIds = tools.filter((t) => t.owner_id === userId).map((t) => t.id);

  let revenueMonthCents = 0;
  let revenueMonthCount = 0;
  if (ownedToolIds.length > 0) {
    const { data: revRows } = await admin
      .from("reservations")
      .select("amount_ttc_cents, status, created_at")
      .in("tool_id", ownedToolIds)
      .gte("created_at", monthStart.toISOString())
      .lte("created_at", monthEnd.toISOString());

    const okStatus = new Set(["paid", "deposit_paid", "completed"]);
    for (const r of revRows ?? []) {
      if (okStatus.has(String(r.status))) {
        revenueMonthCents += Number(r.amount_ttc_cents ?? 0);
        revenueMonthCount += 1;
      }
    }
  }

  const { data: loueurBookings } =
    ownedToolIds.length > 0
      ? await admin
          .from("bookings")
          .select("id, tool_id, start_date, end_date, status, client_id")
          .eq("tenant_id", tenantId)
          .in("tool_id", ownedToolIds)
          .gte("start_date", format(ninetyDaysAgo, "yyyy-MM-dd"))
          .order("start_date", { ascending: false })
          .limit(30)
      : { data: [] };

  const catalogueLines = tools
    .filter((t) => t.is_published)
    .map((t) => {
      const price = formatEUR(t.price_per_day_cents);
      const nw = busyNextWeek.has(t.id)
        ? "occupation réservation la semaine prochaine (vérifier créneaux)"
        : "pas de réservation confirmée/en attente sur la semaine prochaine (indicatif)";
      return `- **${t.title}** (\`${t.slug}\`) — ${price}/j — ${t.category}${t.subcategory ? ` / ${t.subcategory}` : ""} — stock: ${t.stock_status} — ${nw}`;
    });

  const resLines = (userReservations ?? []).map((r: Record<string, unknown>) => {
    const rawTl = r.tools as
      | { title?: string; slug?: string }
      | { title?: string; slug?: string }[]
      | null;
    const tl = Array.isArray(rawTl) ? rawTl[0] : rawTl;
    return `- ${String(r.start_date)} → ${String(r.end_date)} — ${String(r.status)} — ${formatEUR(Number(r.amount_ttc_cents))} — ${tl?.title ?? "?"} (\`${String(tl?.slug ?? "")}\`) — réservation \`${String(r.id)}\``;
  });

  const lbLines = (loueurBookings ?? []).map((b: Record<string, unknown>) => {
    const tt = toolById.get(String(b.tool_id));
    return `- ${String(b.start_date)} → ${String(b.end_date)} — ${String(b.status)} — ${tt?.title ?? "?"} — booking \`${String(b.id)}\`${b.client_id ? ` — client_id ${String(b.client_id)}` : ""}`;
  });

  return [
    `## Fenêtre calendaire`,
    `- Semaine prochaine (indicatif) : **${format(nextWeekStart, "d MMMM yyyy", { locale: fr })}** → **${format(nextWeekEnd, "d MMMM yyyy", { locale: fr })}**`,
    `- Mois courant (CA loueur) : **${format(monthStart, "MMMM yyyy", { locale: fr })}**`,
    ``,
    `## Catégories catalogue`,
    categories.length ? categories.map((c) => `- ${c}`).join("\n") : "- (aucune)",
    ``,
    `## Matériel publié (tenant) — tarifs journaliers & dispo semaine prochaine`,
    catalogueLines.length
      ? catalogueLines.join("\n")
      : "- (aucune fiche publiée)",
    ``,
    `## Réservations du compte (90 derniers jours, en tant que client)`,
    resLines.length ? resLines.join("\n") : "- (aucune)",
    ``,
    `## Chiffre (loueur) — réservations payées/acompte/terminées sur vos annonces ce mois-ci`,
    `- Total TTC agrégé (indicatif) : **${formatEUR(revenueMonthCents)}** sur **${revenueMonthCount}** ligne(s)`,
    ownedToolIds.length === 0
      ? `- Compte sans annonces loueur : seule la vue « client » s’applique pour le CA.`
      : "",
    ``,
    `## Planning interne (loueur) — bookings outils à vous (90 jours)`,
    lbLines.length ? lbLines.join("\n") : "- (aucun ou pas d’annonces)",
  ]
    .filter(Boolean)
    .join("\n");
}
