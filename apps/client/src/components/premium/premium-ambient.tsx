"use client";

import { useReducedMotion } from "framer-motion";

/**
 * Fond immersif (dégradés + “vent” léger) — uniquement pour la DA premium LOC INTER TP.
 * `prefers-reduced-motion` : couches animées désactivées, fond statique conservé.
 */
export function PremiumAmbient() {
  const reduce = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(59,130,246,0.18),transparent_55%),radial-gradient(ellipse_90%_60%_at_100%_50%,rgba(224,123,57,0.08),transparent_50%),linear-gradient(180deg,#070b14_0%,#0c1524_45%,#0a1628_100%)]" />
      {!reduce && (
        <>
          <div
            className="premium-ambient-orb absolute -left-[20%] top-[15%] size-[min(90vw,520px)] rounded-full bg-primary/25 blur-[100px]"
            style={{ animation: "premium-drift 28s ease-in-out infinite" }}
          />
          <div
            className="premium-ambient-orb absolute -right-[15%] bottom-[10%] size-[min(85vw,480px)] rounded-full bg-accent-orange/15 blur-[90px]"
            style={{ animation: "premium-drift 34s ease-in-out infinite reverse" }}
          />
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              background:
                "repeating-linear-gradient(-12deg, transparent, transparent 100px, rgba(255,255,255,0.02) 100px, rgba(255,255,255,0.02) 101px)",
              animation: "premium-wind 80s linear infinite",
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.2]"
            style={{
              background:
                "repeating-linear-gradient(8deg, transparent, transparent 140px, rgba(91,143,212,0.04) 140px, rgba(91,143,212,0.04) 141px)",
              animation: "premium-wind 120s linear infinite reverse",
            }}
          />
        </>
      )}
    </div>
  );
}
