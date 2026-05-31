"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Évite l’optimiseur Next (requête serveur) pour les CDN souvent bloqués en dev (TLS / proxy). */
function imageShouldBypassOptimizer(src: string): boolean {
  if (src.startsWith("blob:") || src.startsWith("data:")) return true;
  try {
    const u = new URL(src);
    if (u.hostname === "images.unsplash.com") return true;
    if (u.hostname.endsWith(".supabase.co")) return true;
    if (
      u.hostname === "res.cloudinary.com" ||
      u.hostname.endsWith(".res.cloudinary.com")
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

type SafeToolImageProps = {
  src: string;
  fallback: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
};

/**
 * Image catalogue / fiche : repli automatique si URL cassée ou hôte non autorisé côté CDN.
 */
export function SafeToolImage({
  src,
  fallback,
  alt,
  fill,
  width,
  height,
  className,
  sizes,
  priority,
  quality,
}: SafeToolImageProps) {
  const [current, setCurrent] = useState(src);
  const unoptimized = imageShouldBypassOptimizer(current);

  return (
    <Image
      src={current}
      alt={alt}
      fill={fill}
      width={width}
      height={height}
      className={cn(className)}
      sizes={sizes}
      priority={priority}
      quality={quality}
      unoptimized={unoptimized}
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
      }}
    />
  );
}
