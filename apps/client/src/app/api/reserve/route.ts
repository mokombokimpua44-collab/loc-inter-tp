import { NextResponse } from "next/server";
import { z } from "zod";
import type { ReserveResponse } from "@/lib/btp/skeleton-contracts";

const bodySchema = z.object({
  equipmentId: z.string().min(1).optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  notes: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const reservationId = `res_mock_${Date.now().toString(36)}`;
  const body: ReserveResponse = {
    ok: true,
    reservationId,
    status: "mock_confirmée",
    echo: parsed.data,
  };
  return NextResponse.json(body);
}
