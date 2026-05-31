import type { SupabaseClient } from "@supabase/supabase-js";

export type AiConversationMode = "client" | "admin" | "context" | "commercial";

/**
 * Ensures a conversation row exists and appends user + assistant messages (service role).
 * Fails closed: errors are swallowed by caller after logging.
 */
/**
 * Tour agent commercial (auth utilisateur) — persistance service role.
 */
export async function persistCommercialTurn(params: {
  admin: SupabaseClient;
  tenantId: string;
  conversationId: string;
  userId: string;
  userContent: string;
  assistantContent: string;
  assistantMetadata?: Record<string, unknown>;
}): Promise<void> {
  const now = new Date().toISOString();
  const { error: upErr } = await params.admin.from("ai_conversations").upsert(
    {
      id: params.conversationId,
      tenant_id: params.tenantId,
      mode: "commercial",
      business_client_id: null,
      external_session_key: `commercial:${params.userId}`,
      created_by: params.userId,
      trace_base: params.conversationId,
      metadata: {},
      updated_at: now,
    },
    { onConflict: "id" }
  );
  if (upErr) throw upErr;

  const { error: mErr } = await params.admin.from("ai_conversation_messages").insert([
    {
      conversation_id: params.conversationId,
      role: "user",
      content: params.userContent.slice(0, 120_000),
      metadata: {},
    },
    {
      conversation_id: params.conversationId,
      role: "assistant",
      content: params.assistantContent.slice(0, 120_000),
      metadata: (params.assistantMetadata ?? {}) as Record<string, unknown>,
    },
  ]);
  if (mErr) throw mErr;
}

export async function persistAiExchange(params: {
  admin: SupabaseClient;
  tenantId: string;
  conversationId: string;
  mode: AiConversationMode;
  userContent: string;
  assistantContent: string;
  businessClientId?: string | null;
  externalSessionKey?: string | null;
}): Promise<void> {
  const now = new Date().toISOString();
  const { error: upErr } = await params.admin.from("ai_conversations").upsert(
    {
      id: params.conversationId,
      tenant_id: params.tenantId,
      mode: params.mode,
      business_client_id: params.businessClientId ?? null,
      external_session_key: params.externalSessionKey ?? null,
      trace_base: params.conversationId,
      updated_at: now,
    },
    { onConflict: "id" }
  );
  if (upErr) throw upErr;

  const { error: mErr } = await params.admin.from("ai_conversation_messages").insert([
    {
      conversation_id: params.conversationId,
      role: "user",
      content: params.userContent.slice(0, 120_000),
      metadata: {},
    },
    {
      conversation_id: params.conversationId,
      role: "assistant",
      content: params.assistantContent.slice(0, 120_000),
      metadata: {},
    },
  ]);
  if (mErr) throw mErr;
}

export async function fetchClientMemoryContext(params: {
  admin: SupabaseClient;
  tenantId: string;
  businessClientId: string;
  limit?: number;
}): Promise<string> {
  const lim = params.limit ?? 12;
  const { data, error } = await params.admin
    .from("client_memory_items")
    .select("content, scope, created_at")
    .eq("tenant_id", params.tenantId)
    .eq("business_client_id", params.businessClientId)
    .is("superseded_at", null)
    .order("created_at", { ascending: false })
    .limit(lim);

  if (error || !data?.length) return "";

  const lines = data.map(
    (row) =>
      `- [${row.scope}] ${row.content}`.slice(0, 2000)
  );
  return ["Mémoire client autorisée (extraits) :", ...lines].join("\n");
}

export async function logMemoryEvent(params: {
  admin: SupabaseClient;
  tenantId: string;
  action: string;
  traceId: string;
  memoryItemId?: string | null;
  conversationId?: string | null;
  actorUserId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await params.admin.from("memory_audit_events").insert({
    tenant_id: params.tenantId,
    action: params.action,
    trace_id: params.traceId,
    memory_item_id: params.memoryItemId ?? null,
    conversation_id: params.conversationId ?? null,
    actor_user_id: params.actorUserId ?? null,
    metadata: params.metadata ?? {},
  });
}

/**
 * Enforces tenant + client isolation for memory reads (caller must pass scoped IDs from auth).
 */
export function assertMemoryScope(params: {
  tenantId: string;
  rowTenantId: string;
  businessClientId: string;
  rowClientId: string;
}): boolean {
  return (
    params.tenantId === params.rowTenantId &&
    params.businessClientId === params.rowClientId
  );
}
