import { NextResponse } from "next/server";
import { loadAuthInsightsData } from "@/lib/auth/load-auth-insights";

export const dynamic = "force-dynamic";

/** Agrégat sécurisé : profils + événements auth (pas de secrets auth.users). */
export async function GET() {
  const data = await loadAuthInsightsData();
  if (!data.ok) {
    if (data.reason === "forbidden") {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }
    if (data.reason === "config") {
      return NextResponse.json(
        { error: "Service role indisponible (configuration)." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: data.message ?? "Erreur." }, { status: 500 });
  }

  return NextResponse.json({ rows: data.rows, tenants: data.tenants });
}
