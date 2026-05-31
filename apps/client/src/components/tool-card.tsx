"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import type { Tool } from "@/lib/database.types";
import { categoryLabel } from "@/lib/listing/btp-categories";
import { formatEUR } from "@/lib/constants";
import { SafeToolImage } from "@/components/safe-tool-image";
import { getPublicEnv } from "@/lib/env";
import { pickToolImageUrl } from "@/lib/media/tool-image";
import { defaultToolFallbackImage } from "@/lib/media/unsplash";
import { buildReserveMessage, type ChantierPrefill } from "@/lib/chantier/reserve-message";
import { cardGridStaggerDelay, springCard } from "@/lib/motion/motion-tokens";
import { VENDEE_DEPARTMENT_NAME, VENDEE_HUB_CITY } from "@/lib/vendee/constants";
import { cn } from "@/lib/utils";

export type { ChantierPrefill } from "@/lib/chantier/reserve-message";

function stockBadge(status: Tool["stock_status"]) {
  switch (status) {
    case "available":
      return (
        <Badge className="border-0 bg-success text-white hover:opacity-90">
          Disponible
        </Badge>
      );
    case "limited":
      return (
        <Badge className="border-0 bg-warning text-white hover:opacity-90">
          Limité
        </Badge>
      );
    default:
      return <Badge variant="destructive">Indisponible</Badge>;
  }
}

export function ToolCard({
  tool,
  index = 0,
  chantierPrefill,
}: {
  tool: Tool;
  index?: number;
  chantierPrefill?: ChantierPrefill;
}) {
  const { cloudinaryCloud, supabaseUrl } = getPublicEnv();
  const fallback =
    cloudinaryCloud
      ? `https://res.cloudinary.com/${cloudinaryCloud}/image/upload/w_1600,q_auto:best,f_auto/v1/placeholder`
      : defaultToolFallbackImage();
  const img = pickToolImageUrl(tool.images, fallback, {
    supabasePublicUrl: supabaseUrl,
  });
  const prefill = encodeURIComponent(buildReserveMessage(tool.title, chantierPrefill));
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        ...springCard,
        delay: cardGridStaggerDelay(index, Boolean(reduceMotion)),
      }}
      whileHover={
        reduceMotion
          ? undefined
          : { y: -4, transition: { type: "spring", stiffness: 400, damping: 22 } }
      }
    >
      <Card className="premium-glass premium-card-hover flex h-full flex-col gap-0 overflow-hidden border-white/12 pt-0 dark:bg-card/40">
        <div className="relative aspect-[4/3] w-full bg-muted">
          <SafeToolImage
            src={img}
            fallback={fallback}
            alt={tool.title}
            fill
            className="object-cover"
            sizes="(max-width:768px) 100vw, 33vw"
            quality={88}
          />
          <div className="absolute left-3 top-3 flex gap-2">
            {stockBadge(tool.stock_status)}
            <Badge variant="secondary" className="normal-case">
              {categoryLabel(tool.category)}
            </Badge>
          </div>
        </div>
        <CardHeader className="gap-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="size-3" />
            <span className={cn(!tool.agencies && "opacity-60")}>
              {tool.agencies?.nom ??
                `${VENDEE_DEPARTMENT_NAME} — ${VENDEE_HUB_CITY} & alentours`}
            </span>
          </p>
          <h3 className="text-lg font-semibold leading-tight line-clamp-2">
            {tool.title}
          </h3>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {tool.description}
          </p>
          <p className="mt-3 text-xl font-bold text-primary">
            {formatEUR(tool.price_per_day_cents)}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / jour
            </span>
          </p>
        </CardContent>
        <CardFooter>
          <div className="grid w-full gap-2">
            <Button
              asChild
              variant="cta"
              className="min-h-11 w-full text-base font-semibold"
            >
              <Link href={`/catalogue?chat=1&msg=${prefill}`}>
                Demander une dispo
              </Link>
            </Button>
            <Button asChild variant="outline" className="min-h-11 w-full">
              <Link href={`/outil/${tool.slug}`}>Voir la fiche</Link>
            </Button>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
