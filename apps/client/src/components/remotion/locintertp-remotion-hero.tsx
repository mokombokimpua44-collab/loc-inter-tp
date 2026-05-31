"use client";

/**
 * Wrapper Remotion autorisé pour le site.
 *
 * Zone interdite (ne pas modifier dans les PRs produit) : compositions sous
 * `src/remotion/compositions/` et logique d’enregistrement dans `src/remotion/Root.tsx`.
 * Ici uniquement : Player, variants, accessibilité (réduit mouvement), calques UI.
 *
 * Voir `AGENTS.md` (Remotion) et `.cursor/rules/loc-inter-tp-remotion-forbidden-zone.mdc`.
 */
import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  BRAND_LOOP_META,
  LocintertpBrandLoop,
} from "@/remotion/compositions/locintertp-brand-loop";

const Player = dynamic(
  () => import("@remotion/player").then((m) => m.Player),
  { ssr: false }
);

/** Dégradé statique de secours (mêmes teintes que la composition Remotion). */
const STATIC_FALLBACK_BG =
  "linear-gradient(148deg, #050d18 0%, #0f2744 48%, #071525 100%)";

type Variant = "ambient" | "card";

type Props = {
  /** Affiche les contrôles transport — strictement réservé au debug local. */
  showControls?: boolean;
  /**
   * `ambient` : calque vidéo en `absolute inset-0` sans cadre (défaut landing).
   * `card`    : ancien rendu encadré (réutilisable hors hero).
   */
  variant?: Variant;
};

/**
 * Animation 2D Remotion intégrée au site — même composition que `npm run remotion:studio`.
 */
export function LocintertpRemotionHero({
  showControls,
  variant = "ambient",
}: Props) {
  const dev = process.env.NODE_ENV === "development";
  const controls = showControls ?? false;
  const prefersReducedMotion = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Drapeau de montage volontairement écrit dans un effet : la valeur de
    // `useReducedMotion()` est `null` côté SSR, on retarde le basculement
    // vers le fallback statique jusqu’après l’hydratation pour éviter un
    // mismatch React.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);
  const reduceMotion = mounted && prefersReducedMotion === true;

  if (variant === "ambient") {
    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950 motion-safe:transition-[opacity,filter] motion-safe:duration-700 motion-safe:ease-out"
        aria-hidden
      >
        {reduceMotion ? (
          <div
            className="absolute inset-0"
            style={{ background: STATIC_FALLBACK_BG }}
          />
        ) : (
          <Player
            component={LocintertpBrandLoop}
            durationInFrames={BRAND_LOOP_META.durationInFrames}
            compositionWidth={BRAND_LOOP_META.width}
            compositionHeight={BRAND_LOOP_META.height}
            fps={BRAND_LOOP_META.fps}
            controls={controls}
            loop
            autoPlay
            style={{
              width: "100%",
              height: "100%",
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-black/25 shadow-2xl ring-1 ring-white/10 motion-safe:transition-shadow motion-safe:duration-300 motion-safe:hover:shadow-primary/20">
      {reduceMotion ? (
        <div
          className="w-full"
          style={{
            aspectRatio: `${BRAND_LOOP_META.width} / ${BRAND_LOOP_META.height}`,
            background: STATIC_FALLBACK_BG,
          }}
        />
      ) : (
        <Player
          component={LocintertpBrandLoop}
          durationInFrames={BRAND_LOOP_META.durationInFrames}
          compositionWidth={BRAND_LOOP_META.width}
          compositionHeight={BRAND_LOOP_META.height}
          fps={BRAND_LOOP_META.fps}
          controls={controls}
          loop
          autoPlay
          style={{
            width: "100%",
            aspectRatio: `${BRAND_LOOP_META.width} / ${BRAND_LOOP_META.height}`,
          }}
        />
      )}
      {dev ? (
        <p className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-1 text-[10px] font-medium text-white/85 backdrop-blur-sm">
          Remotion 2D — Studio :{" "}
          <kbd className="rounded bg-white/15 px-1">npm run remotion:studio</kbd>
        </p>
      ) : null}
    </div>
  );
}
