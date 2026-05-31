import { NextResponse } from "next/server";
import { z } from "zod";
import { searchWebInternal } from "@/lib/agent-tools/search-web-internal";

export const runtime = "nodejs";

const Body = z.object({
  query: z.string().min(1).max(2000),
});

/**
 * Proxy recherche web. Sans clé tierce : réponses démo en français (pas de scraping fragile).
 */
export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const out = await searchWebInternal(parsed.data.query.trim());
  return NextResponse.json(out);
}
