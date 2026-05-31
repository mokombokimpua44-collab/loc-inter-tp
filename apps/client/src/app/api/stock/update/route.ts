import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  toolId: z.string().uuid(),
  dates: z.array(
    z.object({
      d: z.string(),
      status: z.enum(["full", "limited", "none"]),
    })
  ),
});

const patchSchema = z
  .object({
    toolId: z.string().uuid(),
    stockStatus: z.enum(["available", "limited", "unavailable"]).optional(),
    stockUnits: z.number().int().min(0).optional(),
    stockMinimum: z.number().int().min(0).optional(),
  })
  .refine(
    (d) =>
      d.stockStatus !== undefined ||
      d.stockUnits !== undefined ||
      d.stockMinimum !== undefined,
    { message: "Au moins un champ de mise à jour est requis." }
  );

export async function PATCH(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { toolId, stockStatus, stockUnits, stockMinimum } = parsed.data;

  const patch: Record<string, unknown> = {};
  if (stockStatus !== undefined) patch.stock_status = stockStatus;
  if (stockUnits !== undefined) patch.stock_units = stockUnits;
  if (stockMinimum !== undefined) patch.stock_minimum = stockMinimum;

  const { error } = await supabase.from("tools").update(patch).eq("id", toolId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { toolId, dates } = parsed.data;

  const { data: tool } = await supabase
    .from("tools")
    .select("owner_id")
    .eq("id", toolId)
    .maybeSingle();

  if (!tool || tool.owner_id !== user.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const rows = dates.map((x) => ({
    tool_id: toolId,
    d: x.d,
    status: x.status,
  }));

  const { error } = await supabase
    .from("tool_date_availability")
    .upsert(rows, { onConflict: "tool_id,d" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
