import { createClient } from "@/lib/supabase/server";
import { VENDEE_DELIVERY_EUR_PER_KM } from "@/lib/vendee/constants";

const FALLBACK = `Tarifs indicatifs : nacelle 12 m ~250 €/j, mini-pelle ~180 €/j. Villes : La Roche-sur-Yon (0 km), Les Sables ~45 km, Montaigu ~28 km. Livraison ~0,80 €/km depuis La Roche.`;

/** Contexte texte injecté dans le prompt IA (tarifs + villes BDD) pour un tenant donné */
export async function buildVendeeContextForTenant(
  tenantId: string
): Promise<string> {
  try {
    const supabase = await createClient();

    const [{ data: tariffs }, { data: cities }] = await Promise.all([
      supabase
        .from("tariff_refs")
        .select("slug, label, price_per_day_cents, category, reference_note")
        .eq("tenant_id", tenantId)
        .order("slug"),
      supabase
        .from("vendee_cities")
        .select("slug, name, distance_km_from_hub")
        .eq("tenant_id", tenantId)
        .order("distance_km_from_hub"),
    ]);

    const tariffLines = (tariffs ?? [])
      .map(
        (r) =>
          `- ${r.label} (${r.slug}) : ${(r.price_per_day_cents / 100).toFixed(2)} €/j — ${r.category}` +
          (r.reference_note ? ` — ${r.reference_note}` : "")
      )
      .join("\n");

    const cityLines = (cities ?? [])
      .map(
        (c) =>
          `- ${c.name} : ~${c.distance_km_from_hub} km depuis La Roche-sur-Yon (hub)`
      )
      .join("\n");

    return [
      `Règles géographiques : Vendée. Livraison indicatif : ${VENDEE_DELIVERY_EUR_PER_KM} €/km depuis le hub La Roche-sur-Yon (à ajuster au besoin).`,
      "",
      "Tarifs indicatifs journaliers (TTC à calculer avec TVA 20 %) :",
      tariffLines || "- (aucune ligne en base — utiliser prix marché)",
      "",
      "Villes & distances :",
      cityLines || "- La Roche-sur-Yon, Les Sables-d'Olonne, Montaigu-Vendée",
    ].join("\n");
  } catch {
    return FALLBACK;
  }
}
