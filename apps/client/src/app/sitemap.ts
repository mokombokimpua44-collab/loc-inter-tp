import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getPublicEnv().siteUrl.replace(/\/$/, "");
  const routes = [
    "",
    "/catalogue",
    "/contact",
    "/btp",
    "/plomberie",
    "/login",
    "/register",
    "/subscribe",
    "/dashboard",
    "/dashboard/client",
    "/dashboard/loueur",
    "/dashboard/compta",
    "/dashboard/pro",
    "/dashboard/commercial",
    "/dashboard/analytics-bi",
  ];
  return routes.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
