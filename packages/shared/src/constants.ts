/** LOC INTER TP tenant UUID (seeded in multi_tenant migration). */
export const LOC_INTER_TP_TENANT_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

export const PERMISSIONS = {
  memoryRead: "memory.read",
  memoryWrite: "memory.write",
  aiActionsCreate: "ai.actions.create",
  aiActionsApprove: "ai.actions.approve",
  auditRead: "audit.read",
  clientsWrite: "clients.write",
  invoicesWrite: "invoices.write",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
