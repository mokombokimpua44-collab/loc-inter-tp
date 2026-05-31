import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/** Métadonnées partagées entre Studio, Player et Root. */
export const BRAND_LOOP_META = {
  id: "LocintertpBrandLoop",
  durationInFrames: 120,
  fps: 30,
  width: 960,
  height: 540,
} as const;

/**
 * Boucle 2D marque (formes géométriques + typo) — éditable dans Remotion Studio.
 */
export const LocintertpBrandLoop: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = (frame % durationInFrames) / durationInFrames;
  const rot = t * 360;
  const rad = (rot * Math.PI) / 180;

  const driftY = interpolate(Math.sin(frame / 22), [-1, 1], [-14, 14]);
  const breath = interpolate(Math.sin((frame / 28) * Math.PI * 2), [-1, 1], [0.94, 1.06]);
  const titleOp = interpolate(frame, [4, 28], [0, 1], { extrapolateRight: "clamp" });
  const subOp = interpolate(frame, [18, 42], [0, 1], { extrapolateRight: "clamp" });

  const orbitR = 132;
  const x1 = Math.cos(rad) * orbitR;
  const y1 = Math.sin(rad) * orbitR;
  const x2 = Math.cos(rad + 2.1) * (orbitR * 0.62);
  const y2 = Math.sin(rad + 2.1) * (orbitR * 0.62);

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(148deg, #050d18 0%, #0f2744 48%, #071525 100%)",
      }}
    >
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: 300,
            height: 300,
            borderRadius: 36,
            border: "3px solid rgba(56, 189, 248, 0.42)",
            transform: `rotate(${rot * 0.06}deg) scale(${breath}) translateY(${driftY}px)`,
            boxShadow:
              "0 0 0 1px rgba(255,255,255,0.06) inset, 0 0 72px rgba(56, 189, 248, 0.12)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 76,
            height: 76,
            borderRadius: 18,
            background: "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
            transform: `translate(${x1}px, ${y1}px) rotate(${rot}deg)`,
            boxShadow: "0 12px 32px rgba(251, 146, 60, 0.4)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 52,
            height: 52,
            borderRadius: 14,
            background: "rgba(56, 189, 248, 0.55)",
            transform: `translate(${x2}px, ${y2}px)`,
            boxShadow: "0 8px 24px rgba(56, 189, 248, 0.25)",
          }}
        />
        <div
          style={{
            position: "absolute",
            marginTop: -200,
            fontFamily:
              'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
            fontWeight: 800,
            fontSize: 46,
            color: "#f8fafc",
            letterSpacing: "-0.03em",
            opacity: titleOp,
            textShadow: "0 4px 28px rgba(0,0,0,0.5)",
          }}
        >
          LOC INTER TP
        </div>
        <div
          style={{
            position: "absolute",
            marginTop: 196,
            fontFamily:
              'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
            fontSize: 17,
            fontWeight: 600,
            color: "rgba(186, 230, 253, 0.92)",
            textTransform: "uppercase",
            letterSpacing: "0.32em",
            opacity: subOp,
          }}
        >
          Location BTP · Vendée
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
