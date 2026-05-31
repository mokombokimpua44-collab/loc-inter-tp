"use client";

import { useReportWebVitals } from "next/web-vitals";

/**
 * Journalise les métriques Core Web Vitals en développement (aucun envoi réseau).
 */
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (process.env.NODE_ENV !== "development") return;
    console.debug(`[web-vitals] ${metric.name}`, metric.value, metric.rating ?? "");
  });
  return null;
}
