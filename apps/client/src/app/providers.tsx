"use client";

import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import {
  TenantProvider,
  type TenantPayload,
} from "@/components/tenant-provider";
import { ChatbotDebugProbe } from "@/components/chat/chatbot-debug-probe";
import { LocintertpChatbot } from "@/components/chat/locintertp-chatbot";
import { CommercialAgentWidget } from "@/components/commercial-agent-widget";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { PremiumAmbient } from "@/components/premium/premium-ambient";
import { WebVitalsReporter } from "@/components/performance/web-vitals";
import { Toaster } from "@/components/ui/sonner";

export function Providers({
  children,
  tenant,
}: {
  children: React.ReactNode;
  tenant: TenantPayload;
}) {
  const premiumNavy =
    tenant.slug === "loc-inter-tp" || tenant.slug === "btp-agent-pro";

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme={premiumNavy ? "dark" : "light"}
      enableSystem={false}
      forcedTheme={premiumNavy ? "dark" : undefined}
    >
      <TenantProvider value={tenant}>
        <WebVitalsReporter />
        {premiumNavy ? <PremiumAmbient /> : null}
        {children}
        <MobileBottomNav />
        <Suspense fallback={null}>
          <ChatbotDebugProbe />
          <LocintertpChatbot />
        </Suspense>
        <CommercialAgentWidget />
        <Toaster position="top-center" richColors />
        <Analytics />
      </TenantProvider>
    </ThemeProvider>
  );
}
