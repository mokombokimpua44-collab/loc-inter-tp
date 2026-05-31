import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export function hashRequesterKey(key: string): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 24);
}

type LogEventType =
  | "session_start"
  | "tool_invocation"
  | "tool_result"
  | "model_decision"
  | "escalation"
  | "error";

/**
 * Enregistre un événement d’audit assistant (Supabase si service role dispo, sinon console structurée).
 */
export async function logAssistantEvent(params: {
  tenantId: string;
  correlationId: string;
  requesterHash: string;
  eventType: LogEventType;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const payload = {
    tenant_id: params.tenantId,
    correlation_id: params.correlationId,
    event_type: params.eventType,
    summary: params.summary.slice(0, 2000),
    metadata: params.metadata ?? {},
    requester_hash: params.requesterHash,
  };

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("assistant_chat_logs").insert(payload);
    if (error) {
      console.warn("[assistant_log] insert failed", error.message, payload);
    }
  } catch {
    console.info("[assistant_log]", JSON.stringify({ ...payload, _fallback: true }));
  }
}
