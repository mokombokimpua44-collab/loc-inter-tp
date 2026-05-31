"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readChantier } from "@/lib/chantier/chantier-storage";
import { buildReserveMessage } from "@/lib/chantier/reserve-message";

export function OutilReservePrimaryCta({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const [href, setHref] = useState(
    () =>
      `/outil/${slug}?chat=1&msg=${encodeURIComponent(buildReserveMessage(title, undefined))}`
  );

  useEffect(() => {
    const chantier = readChantier();
    queueMicrotask(() => {
      setHref(
        `/outil/${slug}?chat=1&msg=${encodeURIComponent(buildReserveMessage(title, chantier ?? undefined))}`
      );
    });
  }, [title, slug]);

  return (
    <Button asChild size="lg" variant="cta">
      <Link href={href}>Demander une disponibilité</Link>
    </Button>
  );
}
