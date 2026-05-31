import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeDateIso, normalizeEuro, normalizeSiret } from "@/lib/tracktorCsv";

type Row = Record<string, string>;
type Body = {
  clients?: Row[];
  engins?: Row[];
  historique?: Row[];
};

function pick(r: Row, keys: string[]): string {
  for (const k of keys) {
    const v = r[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !serviceRole) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY manquant (import serveur)." },
      { status: 503 }
    );
  }

  const authHeader =
    req.headers.get("authorization") ?? req.headers.get("Authorization");
  const jwt = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  const supabase = createAdminClient();
  let userId: string | null = null;
  if (jwt) {
    const { data } = await supabase.auth.getUser(jwt);
    userId = data.user?.id ?? null;
  }
  if (!userId) {
    return NextResponse.json(
      { ok: false, error: "Non authentifié. Reconnectez-vous puis réessayez." },
      { status: 401 }
    );
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "JSON invalide." }, { status: 400 });
  }

  const clients = Array.isArray(body.clients) ? body.clients : [];
  const engins = Array.isArray(body.engins) ? body.engins : [];
  const historique = Array.isArray(body.historique) ? body.historique : [];

  let insertedEntreprises = 0;
  let insertedClients = 0;
  const siretToEntrepriseId = new Map<string, string>();
  const tracktorClientIdToClientId = new Map<string, string>();

  for (const r of clients) {
    const siret = normalizeSiret(pick(r, ["siret", "SIRET", "Siret"]));
    const nom =
      pick(r, [
        "nom",
        "Nom",
        "client",
        "Client",
        "raison_sociale",
        "Raison sociale",
      ]) || "Client";
    const email = pick(r, ["email", "Email", "e-mail", "E-mail"]) || null;
    const tel = pick(r, ["tel", "Téléphone", "telephone", "Téléphone portable"]) || null;
    const adresse = pick(r, ["adresse", "Adresse"]) || null;
    const ville = pick(r, ["ville", "Ville"]) || null;
    const cp = pick(r, ["code_postal", "CP", "Code postal", "postal"]) || null;
    const tracktorId = pick(r, ["id", "ID", "tracktor_id", "Tracktor ID"]) || null;

    let entrepriseId: string | null = null;
    if (siret) {
      const siretStr = siret;
      entrepriseId = siretToEntrepriseId.get(siretStr) ?? null;
      if (!entrepriseId) {
        const siren = siretStr.slice(0, 9);
        const up = await supabase
          .from("entreprises")
          .upsert(
            {
              siret: siretStr,
              siren,
              raison_sociale: nom,
            },
            { onConflict: "siret" }
          )
          .select("id")
          .maybeSingle();
        const insertedId = up.data?.id as string | null | undefined;
        if (insertedId) {
          entrepriseId = insertedId;
          siretToEntrepriseId.set(siretStr, insertedId);
          insertedEntreprises += 1;
        }
      }
    }

    const upClient = await supabase
      .from("clients")
      .upsert(
        {
          user_id: userId,
          tracktor_id: tracktorId,
          entreprise_id: entrepriseId,
          siret,
          nom,
          email,
          tel,
          adresse,
          ville,
          code_postal: cp,
        },
        { onConflict: "tracktor_id" }
      )
      .select("id");

    const cid = upClient.data?.[0]?.id as string | undefined;
    if (cid) {
      insertedClients += 1;
      if (tracktorId) tracktorClientIdToClientId.set(tracktorId, cid);
    }
  }

  let insertedEngins = 0;
  const tracktorEnginIdToEnginId = new Map<string, string>();
  for (const r of engins) {
    const tracktorId = pick(r, ["id", "ID", "tracktor_id", "Tracktor ID"]) || null;
    const type = pick(r, ["type", "Type", "nom", "Nom"]) || "Engin";
    const ville = pick(r, ["ville", "Ville"]) || "—";
    const prix =
      normalizeEuro(pick(r, ["prix_jour", "Prix/jour", "prix", "Prix"])) ?? 0;

    const upEngin = await supabase
      .from("engins")
      .upsert(
        {
          tracktor_id: tracktorId,
          type,
          ville,
          prix_jour: prix,
          user_id: userId,
          published_by: userId,
        },
        { onConflict: "tracktor_id" }
      )
      .select("id");

    const eid = upEngin.data?.[0]?.id as string | undefined;
    if (eid) {
      insertedEngins += 1;
      if (tracktorId) tracktorEnginIdToEnginId.set(tracktorId, eid);
    }
  }

  let insertedLocations = 0;
  for (const r of historique) {
    const tracktorId = pick(r, ["id", "ID", "tracktor_id", "Tracktor ID"]) || null;
    const tracktorEnginId =
      pick(r, ["engin_id", "Engin ID", "equipment_id", "Equipment ID"]) || null;
    const tracktorClientId =
      pick(r, ["client_id", "Client ID", "customer_id", "Customer ID"]) || null;

    const dateDebut = normalizeDateIso(
      pick(r, ["date_debut", "Début", "start_date", "Start date"])
    );
    const dateFin = normalizeDateIso(pick(r, ["date_fin", "Fin", "end_date", "End date"]));
    const total = normalizeEuro(pick(r, ["total", "Montant", "amount", "Amount"]));
    const assuranceRaw = pick(r, ["assurance", "Assurance", "insurance"]);
    const assurance = ["1", "true", "oui", "yes"].includes(
      String(assuranceRaw).trim().toLowerCase()
    );
    const statut = pick(r, ["statut", "Statut", "status", "Status"]) || null;

    const engin_id = tracktorEnginId
      ? tracktorEnginIdToEnginId.get(tracktorEnginId) ?? null
      : null;
    const client_id = tracktorClientId
      ? tracktorClientIdToClientId.get(tracktorClientId) ?? null
      : null;

    const upLoc = await supabase
      .from("locations")
      .upsert(
        {
          user_id: userId,
          tracktor_id: tracktorId,
          engin_id,
          client_id,
          date_debut: dateDebut,
          date_fin: dateFin,
          assurance,
          total,
          statut,
          source: "tracktor",
        },
        { onConflict: "tracktor_id" }
      )
      .select("id");

    if (upLoc.data?.[0]?.id) insertedLocations += 1;
  }

  return NextResponse.json({
    ok: true,
    inserted: {
      entreprises: insertedEntreprises,
      clients: insertedClients,
      engins: insertedEngins,
      locations: insertedLocations,
    },
  });
}

