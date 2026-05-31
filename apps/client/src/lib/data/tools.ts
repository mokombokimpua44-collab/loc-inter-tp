import type { Agency, Tool, ToolCategory } from "@/lib/database.types";
import { hasSupabase } from "@/lib/env";
import { MOCK_AGENCIES, MOCK_TOOLS } from "@/lib/mock-data";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";

function mapToolRow(row: Record<string, unknown>, agencies: Map<string, Agency>): Tool {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: row.description ? String(row.description) : null,
    category: row.category as ToolCategory,
    subcategory: row.subcategory ? String(row.subcategory) : null,
    price_per_day_cents: Number(row.price_per_day_cents),
    deposit_cents:
      row.deposit_cents != null && row.deposit_cents !== ""
        ? Number(row.deposit_cents)
        : undefined,
    agence_id: String(row.agence_id),
    owner_id: row.owner_id ? String(row.owner_id) : null,
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    specs:
      row.specs && typeof row.specs === "object"
        ? (row.specs as Record<string, string>)
        : {},
    stock_status: row.stock_status as Tool["stock_status"],
    is_published: Boolean(row.is_published),
    location_city: row.location_city != null ? String(row.location_city) : null,
    location_lat:
      row.location_lat != null && row.location_lat !== ""
        ? Number(row.location_lat)
        : null,
    location_lng:
      row.location_lng != null && row.location_lng !== ""
        ? Number(row.location_lng)
        : null,
    availability_start: row.availability_start
      ? String(row.availability_start).slice(0, 10)
      : null,
    availability_end: row.availability_end
      ? String(row.availability_end).slice(0, 10)
      : null,
    condition_grade: row.condition_grade != null ? String(row.condition_grade) : null,
    eco_label:
      row.eco_label != null && row.eco_label !== ""
        ? Boolean(row.eco_label)
        : undefined,
    created_at: row.created_at ? String(row.created_at) : undefined,
    agencies: agencies.get(String(row.agence_id)) ?? null,
    tenant_id:
      row.tenant_id != null && String(row.tenant_id).length > 0
        ? String(row.tenant_id)
        : undefined,
  };
}

async function loadAgencyMap(): Promise<Map<string, Agency>> {
  const map = new Map<string, Agency>();
  MOCK_AGENCIES.forEach((a) => map.set(a.id, a));
  if (!hasSupabase()) return map;

  const supabase = await createClient();
  const { data } = await supabase.from("agencies").select("*");
  data?.forEach((a) => {
    map.set(a.id, a as Agency);
  });
  return map;
}

function toolMatchesVille(t: Tool, ville: string): boolean {
  const v = ville.trim().toLowerCase();
  if (!v) return true;
  const city = t.location_city?.toLowerCase() ?? "";
  if (city.includes(v)) return true;
  const agency = MOCK_AGENCIES.find((a) => a.id === t.agence_id);
  if (!agency) return false;
  return (
    agency.nom.toLowerCase().includes(v) ||
    agency.adresse.toLowerCase().includes(v)
  );
}

export async function listTools(options?: {
  category?: ToolCategory;
  q?: string;
  ville?: string;
  limit?: number;
  offset?: number;
}): Promise<Tool[]> {
  const limit = options?.limit ?? 24;
  const offset = options?.offset ?? 0;

  const { id: tenantId } = await getCurrentTenant();

  if (!hasSupabase()) {
    let list = [...MOCK_TOOLS].filter(
      (x) => !x.tenant_id || x.tenant_id === tenantId
    );
    if (options?.category) {
      list = list.filter((x) => x.category === options.category);
    }
    if (options?.q) {
      const qq = options.q.toLowerCase();
      list = list.filter(
        (x) =>
          x.title.toLowerCase().includes(qq) ||
          (x.description?.toLowerCase().includes(qq) ?? false)
      );
    }
    if (options?.ville?.trim()) {
      list = list.filter((x) => toolMatchesVille(x, options.ville!));
    }
    const agencies = await loadAgencyMap();
    return list
      .slice(offset, offset + limit)
      .map((t) => mapToolRow(t as unknown as Record<string, unknown>, agencies));
  }

  const supabase = await createClient();
  const agencies = await loadAgencyMap();

  let q = supabase
    .from("tools")
    .select("*")
    .eq("is_published", true)
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (options?.category) {
    q = q.eq("category", options.category);
  }
  if (options?.q) {
    const term = options.q.replace(/%/g, "");
    q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }
  if (options?.ville?.trim()) {
    const v = options.ville.trim();
    q = q.ilike("location_city", `%${v}%`);
  }

  const { data, error } = await q;
  if (error || !data?.length) {
    let list = [...MOCK_TOOLS];
    if (options?.category) {
      list = list.filter((x) => x.category === options.category);
    }
    if (options?.q) {
      const qq = options.q.toLowerCase();
      list = list.filter(
        (x) =>
          x.title.toLowerCase().includes(qq) ||
          (x.description?.toLowerCase().includes(qq) ?? false)
      );
    }
    if (options?.ville?.trim()) {
      list = list.filter((x) => toolMatchesVille(x, options.ville!));
    }
    return list
      .slice(offset, offset + limit)
      .map((t) => mapToolRow(t as unknown as Record<string, unknown>, agencies));
  }

  return data.map((row) => mapToolRow(row as Record<string, unknown>, agencies));
}

export async function getToolBySlug(slug: string): Promise<Tool | null> {
  const agencies = await loadAgencyMap();
  const { id: tenantId } = await getCurrentTenant();

  if (!hasSupabase()) {
    const t = MOCK_TOOLS.find(
      (x) => x.slug === slug && (!x.tenant_id || x.tenant_id === tenantId)
    );
    return t ? mapToolRow(t as unknown as Record<string, unknown>, agencies) : null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tools")
    .select("*")
    .eq("slug", slug)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error || !data) {
    const t = MOCK_TOOLS.find((x) => x.slug === slug);
    return t ? mapToolRow(t as unknown as Record<string, unknown>, agencies) : null;
  }

  return mapToolRow(data as Record<string, unknown>, agencies);
}

export async function getFeaturedTools(): Promise<Tool[]> {
  const all = await listTools({ limit: 6, offset: 0 });
  return all.slice(0, 6);
}
