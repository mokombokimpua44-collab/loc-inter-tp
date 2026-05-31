import { listTools } from "@/lib/data/tools";
import type { ToolCategory } from "@/lib/database.types";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const offset = Number(searchParams.get("offset") ?? "0");
  const limit = Number(searchParams.get("limit") ?? "12");
  const q = searchParams.get("q") ?? undefined;
  const ville = searchParams.get("ville") ?? undefined;
  const category = searchParams.get("category") as ToolCategory | null;

  const tools = await listTools({
    q,
    ville,
    category: category === "btp" || category === "plomberie" ? category : undefined,
    limit,
    offset,
  });

  return NextResponse.json({ tools });
}
