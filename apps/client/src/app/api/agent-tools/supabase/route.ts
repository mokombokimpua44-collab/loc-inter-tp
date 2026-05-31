import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseReadInternal } from "@/lib/agent-tools/supabase-read-internal";

export const runtime = "nodejs";

const Body = z.object({
  table: z.string().min(1).max(64),
  limit: z.number().min(1).max(50).optional(),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, rows: [], error: "JSON invalide." },
      { status: 400 }
    );
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        rows: [],
        error: "Requête invalide.",
      },
      { status: 400 }
    );
  }

  const limit = parsed.data.limit ?? 10;
  const out = await supabaseReadInternal(parsed.data.table, limit);
  if (!out.ok) {
    return NextResponse.json(
      { ok: false, rows: [], error: out.error ?? "Erreur." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    rows: out.rows,
  });
}
