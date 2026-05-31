import type { Role } from "@locintertp/auth";

export type MemoryKind = "session" | "summary" | "long_term" | "policy";

export type ChannelKind = "client" | "admin" | "web" | "browser";

export type ActionStatus =
  | "pending"
  | "needs_approval"
  | "approved"
  | "executed"
  | "failed"
  | "blocked";

/**
 * Contexte métier pour une requête IA / Prisma : tenant Prisma, identité Supabase, rôle plateforme IA.
 */
export interface TenantContext {
  /** ID Prisma (cuid) ai_platform.tenants */
  tenantId: string;
  /** UUID public.tenants (Supabase) */
  publicTenantId: string;
  /** auth.users.id */
  userId: string;
  role: Role;
  /** Permissions public.* effectives pour ce tenant (moindre privilège côté app métier) */
  permissionCodes: string[];
  clientId?: string;
}

export interface ConversationInput {
  conversationId?: string;
  channel: ChannelKind;
  message: string;
  clientId?: string;
  metadata?: Record<string, unknown>;
}

export interface MemoryItemDTO {
  id: string;
  tenantId: string;
  clientId?: string | null;
  memoryType: MemoryKind;
  key: string;
  value: Record<string, unknown>;
  confidence: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AIActionDTO {
  id: string;
  tenantId: string;
  clientId?: string | null;
  conversationId?: string | null;
  actionType: string;
  payload: Record<string, unknown>;
  status: ActionStatus;
  requiresApproval: boolean;
  result?: Record<string, unknown> | null;
}
