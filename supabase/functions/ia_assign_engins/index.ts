/**
 * LOC INTER TP — Edge Function : matching engins disponibles par proximité GPS.
 *
 * POST JSON : { "chantier_id": "uuid", "location": { "lat": number, "lng": number } }
 * Réponse : { ok, matches[], planning_hint, message }
 *
 * Déploiement :
 *   supabase functions deploy ia_assign_engins --no-verify-jwt
 * (ou --verify-jwt si vous contrôlez l’auth côté client ; ajuster CORS.)
 *
 * Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (injectées par Supabase).
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const r1 = (lat1 * Math.PI) / 180;
  const r2 = (lat2 * Math.PI) / 180;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(r1) * Math.cos(r2) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function rowLatLng(row: Record<string, unknown>): { lat: number; lng: number } | null {
  const la = row.latitude != null ? Number(row.latitude) : null;
  const lo = row.longitude != null ? Number(row.longitude) : null;
  if (
    la != null &&
    lo != null &&
    Number.isFinite(la) &&
    Number.isFinite(lo)
  ) {
    return { lat: la, lng: lo };
  }
  const gps = row.gps as { lat?: number; lng?: number } | null | undefined;
  if (
    gps != null &&
    typeof gps.lat === "number" &&
    typeof gps.lng === "number"
  ) {
    return { lat: gps.lat, lng: gps.lng };
  }
  return null;
}

type Body = {
  chantier_id?: string;
  location?: { lat?: number; lng?: number };
  limit?: number;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: "SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ ok: false, error: "Méthode non autorisée." }),
        {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: "Corps JSON invalide." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const chantierId = body.chantier_id?.trim();
    if (!chantierId) {
      return new Response(
        JSON.stringify({ ok: false, error: "chantier_id requis." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const refLat = body.location?.lat;
    const refLng = body.location?.lng;
    const hasRef =
      refLat != null &&
      refLng != null &&
      Number.isFinite(refLat) &&
      Number.isFinite(refLng);

    const maxRows = Math.min(Math.max(body.limit ?? 80, 1), 300);

    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: rows, error: qErr } = await supabase
      .from("engins")
      .select(
        "id, type, ville, prix_jour, tel, availability, status, latitude, longitude, gps, dispo_dates"
      )
      .eq("availability", "available")
      .limit(maxRows);

    if (qErr) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: qErr.message,
          hint: "Vérifiez que la colonne availability existe (migration marketplace).",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const list = (rows ?? []) as Record<string, unknown>[];

    const withCoords = list
      .map((row) => {
        const ll = rowLatLng(row);
        if (!ll) return null;
        const distance_km = hasRef
          ? haversineKm(refLat, refLng, ll.lat, ll.lng)
          : null;
        return {
          engin_id: String(row.id),
          type: String(row.type ?? ""),
          ville: String(row.ville ?? ""),
          prix_jour: row.prix_jour,
          tel: row.tel ?? null,
          lat: ll.lat,
          lng: ll.lng,
          distance_km,
          dispo_dates: row.dispo_dates ?? null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x != null);

    if (hasRef) {
      withCoords.sort((a, b) => {
        const da = a.distance_km ?? Infinity;
        const db = b.distance_km ?? Infinity;
        return da - db;
      });
    }

    const matches = withCoords.slice(0, 25);

    return new Response(
      JSON.stringify({
        ok: true,
        chantier_id: chantierId,
        reference: hasRef ? { lat: refLat, lng: refLng } : null,
        count_catalog: list.length,
        count_with_gps: withCoords.length,
        matches,
        planning_hint: {
          message:
            "Répartition suggérée côté app : répartir `matches` sur la semaine (round-robin) ou affecter au premier jour.",
        },
        message: hasRef
          ? `${matches.length} engin(s) disponible(s) avec coordonnées, tri(s) par distance.`
          : `${matches.length} engin(s) avec coordonnées GPS (tri par défaut : ordre catalogue). Indiquez location pour le tri proximité.`,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur interne.";
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
