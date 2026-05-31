import type { Viewport } from "next";

/** PWA / mobile : cohérent avec le manifest (theme dynamique côté client via CSS vars). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1B4F8A" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1524" },
  ],
};
