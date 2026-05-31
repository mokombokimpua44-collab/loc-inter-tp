import Link from "next/link";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/dashboard/pro", label: "Devis & parc" },
  { href: "/dashboard/pro/messagerie", label: "Messagerie pro" },
  { href: "/dashboard/client", label: "Réservations" },
  { href: "/dashboard/loueur", label: "Loueur" },
  { href: "/dashboard/compta", label: "Compta" },
  { href: "/dashboard/devis", label: "Devis" },
  { href: "/dashboard/commercial", label: "Commercial" },
  { href: "/dashboard/analytics-bi", label: "Analyse" },
];

export function DashboardLayout({
  children,
  active,
}: {
  children: React.ReactNode;
  active?: string;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Console professionnelle</h1>
      <p className="text-muted-foreground mt-1 max-w-2xl">
        LOC INTER TP — devis, parc matériel, réservations, facturation et suivi commercial.
      </p>
      <div className="mt-6 flex flex-wrap gap-2 border-b pb-4">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted",
              active === t.href && "bg-primary text-primary-foreground hover:bg-primary"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
