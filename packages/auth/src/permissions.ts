import type { Role } from "./roles";
import {
  canApproveActions,
  canExecuteSensitiveWithoutApproval,
  canReadAuditLogs,
  canWriteMemory,
} from "./roles";

export type Permission =
  | "memory:read"
  | "memory:write"
  | "actions:create"
  | "actions:approve"
  | "audit:read"
  | "chat:invoke";

export function hasPermission(role: Role, permission: Permission): boolean {
  switch (permission) {
    case "memory:read":
      return true;
    case "memory:write":
      return canWriteMemory(role);
    case "actions:create":
      return role !== "readonly" && role !== "client_user";
    case "actions:approve":
      return canApproveActions(role);
    case "audit:read":
      return canReadAuditLogs(role);
    case "chat:invoke":
      return true;
    default:
      return false;
  }
}

export { canExecuteSensitiveWithoutApproval };
