import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function getAvailabilitySummary(toolId: string): Promise<string> {
  if (!hasSupabase()) {
    return "Disponibilité : renseignée après configuration Supabase (mock : sous 7 jours).";
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("tool_date_availability")
    .select("d, status")
    .eq("tool_id", toolId)
    .order("d", { ascending: true })
    .limit(60);

  if (!data?.length) {
    return "Disponible — planifiez vos dates à la réservation.";
  }

  const full = data.filter((x) => x.status === "full" || x.status === "limited");
  if (!full.length) {
    return "Créneaux à confirmer avec l’agence.";
  }

  const first = full[0].d;
  const last = full[full.length - 1].d;
  const df = new Date(first).toLocaleDateString("fr-FR");
  const dl = new Date(last).toLocaleDateString("fr-FR");
  return `Disponibilité indicative du ${df} au ${dl} (temps réel dans le dashboard loueur).`;
}
