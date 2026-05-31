"use client";

import { useEffect, useState } from "react";
import { readChantier, type ChantierPayload } from "@/lib/chantier/chantier-storage";

/**
 * Rappelle le contexte « chantier » (ville / dates) issu du catalogue, pour pré-remplir la conversation.
 */
export function OutilChantierBanner() {
  const [chantier, setChantier] = useState<ChantierPayload | null>(null);

  useEffect(() => {
    // sessionStorage n'existe qu'après hydratation
    queueMicrotask(() => {
      setChantier(readChantier());
    });
  }, []);

  if (!chantier) return null;
  const bits: string[] = [];
  if (chantier.ville?.trim()) bits.push(chantier.ville.trim());
  if (chantier.start && chantier.end) bits.push(`${chantier.start} → ${chantier.end}`);
  else if (chantier.start) bits.push(`à partir du ${chantier.start}`);
  if (chantier.q?.trim()) bits.push(`recherche « ${chantier.q.trim()} »`);
  if (bits.length === 0) return null;

  return (
    <div className="mb-6 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm text-foreground">
      <span className="font-semibold text-primary">Votre besoin (catalogue)</span>
      <span className="text-muted-foreground"> — </span>
      {bits.join(" · ")}
    </div>
  );
}
