import { NextResponse } from "next/server";
import { resolvePlatformContext } from "@/lib/platform/resolve-context";

export const runtime = "nodejs";

export async function POST() {
  const ctx = await resolvePlatformContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Contexte plateforme indisponible (session, DATABASE_URL ou utilisateur ai_platform.users)." },
      { status: 401 }
    );
  }
  return NextResponse.json({ context: ctx });
}
