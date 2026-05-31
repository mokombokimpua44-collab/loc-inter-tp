"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PRO_MESSAGING_SAFETY_BODY,
  PRO_MESSAGING_SAFETY_BODY_SHORT,
  PRO_MESSAGING_SAFETY_HELP_PATH,
  PRO_MESSAGING_SAFETY_TITLE,
} from "@/lib/pro-messaging/constants";

type ProMessagingSafetyBannerProps = {
  acknowledged: boolean;
  onAcknowledge: () => void | Promise<void>;
  busy?: boolean;
};

/**
 * Bannière obligatoire à l’ouverture d’un nouveau fil messagerie pro (recommandation de refus hors plateforme).
 */
export function ProMessagingSafetyBanner({
  acknowledged,
  onAcknowledge,
  busy,
}: ProMessagingSafetyBannerProps) {
  if (acknowledged) return null;

  return (
    <Card className="border-amber-500/40 bg-amber-500/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-amber-950 dark:text-amber-100">
          {PRO_MESSAGING_SAFETY_TITLE}
        </CardTitle>
        <CardDescription className="text-amber-900/90 dark:text-amber-50/90 sm:hidden">
          {PRO_MESSAGING_SAFETY_BODY_SHORT}
        </CardDescription>
        <CardDescription className="hidden text-amber-900/90 dark:text-amber-50/90 sm:block">
          {PRO_MESSAGING_SAFETY_BODY}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          onClick={() => void onAcknowledge()}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? "Enregistrement…" : "J’ai lu et je comprends"}
        </Button>
        <Button type="button" size="sm" variant="outline" asChild>
          <Link href={PRO_MESSAGING_SAFETY_HELP_PATH}>En savoir plus</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
