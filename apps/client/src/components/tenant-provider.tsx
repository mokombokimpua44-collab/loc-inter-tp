"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { TenantBranding } from "@/lib/tenant/types";

export type TenantPayload = {
  id: string;
  slug: string;
  name: string;
  branding: TenantBranding;
};

const TenantContext = createContext<TenantPayload | null>(null);

export function TenantProvider({
  value,
  children,
}: {
  value: TenantPayload;
  children: ReactNode;
}) {
  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenantOptional(): TenantPayload | null {
  return useContext(TenantContext);
}
