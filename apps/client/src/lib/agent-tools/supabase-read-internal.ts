import { createClient } from "@/lib/supabase/server";

const ALLOWED = new Set(["tools", "agencies", "bookings", "engins"]);

export async function supabaseReadInternal(
  table: string,
  limit: number
): Promise<{ ok: boolean; rows: unknown[]; error?: string }> {
  if (!ALLOWED.has(table)) {
    return { ok: false, rows: [], error: "Table non autorisée." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .limit(Math.min(Math.max(1, limit), 50));

  if (error) {
    return { ok: false, rows: [], error: error.message };
  }

  return { ok: true, rows: data ?? [] };
}
