import {
  canExecuteSensitiveWithoutApproval,
  type Role,
} from "@locintertp/auth";

export type ActionTier = "allowed" | "approval_required" | "blocked";

const REGISTRY: Record<string, ActionTier> = {
  draft_quote: "allowed",
  create_summary: "allowed",
  create_task: "allowed",
  draft_message: "allowed",
  search_catalogue: "allowed",
  list_clients: "allowed",
  send_quote_final: "approval_required",
  delete_record: "approval_required",
  billing_confirm: "approval_required",
  change_permissions: "approval_required",
  external_send: "approval_required",
  raw_sql: "blocked",
  impersonate_user: "blocked",
};

export function classifyAction(actionType: string): ActionTier {
  return REGISTRY[actionType] ?? "approval_required";
}

export interface GuardResult {
  ok: boolean;
  tier: ActionTier;
  reason?: string;
}

/**
 * Fail closed : inconnu → approval_required ; actions bloquées toujours refusées.
 */
export function guardAction(params: {
  actionType: string;
  role: Role;
}): GuardResult {
  const tier = classifyAction(params.actionType);
  if (tier === "blocked") {
    return { ok: false, tier, reason: "action_blocked_by_policy" };
  }
  if (tier === "approval_required") {
    if (canExecuteSensitiveWithoutApproval(params.role)) {
      return { ok: true, tier };
    }
    return { ok: false, tier, reason: "approval_required" };
  }
  return { ok: true, tier: "allowed" };
}
