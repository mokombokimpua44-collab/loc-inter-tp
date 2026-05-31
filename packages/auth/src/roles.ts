import type { Role } from "@locintertp/db";

export type { Role };

export const ROLES: Role[] = [
  "super_admin",
  "internal_admin",
  "operator",
  "support",
  "client_user",
  "partner_user",
  "readonly",
];

export function isStaffRole(role: Role): boolean {
  return (
    role === "super_admin" ||
    role === "internal_admin" ||
    role === "operator" ||
    role === "support" ||
    role === "partner_user"
  );
}

export function canApproveActions(role: Role): boolean {
  return (
    role === "super_admin" ||
    role === "internal_admin" ||
    role === "operator"
  );
}

export function canReadAuditLogs(role: Role): boolean {
  return (
    role === "super_admin" ||
    role === "internal_admin" ||
    role === "operator" ||
    role === "support" ||
    role === "partner_user"
  );
}

export function canWriteMemory(role: Role): boolean {
  return role !== "readonly";
}

export function canExecuteSensitiveWithoutApproval(role: Role): boolean {
  return role === "super_admin" || role === "internal_admin";
}
