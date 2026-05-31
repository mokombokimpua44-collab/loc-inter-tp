/**
 * DATABASE_URL = chaîne Postgres (ex. Supabase « Connection string » mode session ou pooler).
 * Utilisée uniquement côté serveur par Prisma.
 */
export function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL requis pour la plateforme IA Prisma");
  }
  return url;
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}
