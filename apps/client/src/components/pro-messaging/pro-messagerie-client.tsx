"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Redirection vers le squelette messagerie pro (démo dashboard). */
export function ProMessagerieClient({ selfUserId: _selfUserId }: { selfUserId: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace("/messagerie-pro");
  }, [router]);
  return (
    <p className="text-sm text-muted-foreground">
      Redirection vers la messagerie professionnelle…
    </p>
  );
}
