import type { ReactNode } from "react";
import Link from "next/link";
import { Building2, Code2, HardHat, MessageSquare, Warehouse } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/btp-company", label: "Entreprise BTP", Icon: Building2 },
  { href: "/site-manager", label: "Chantier", Icon: HardHat },
  { href: "/rental-company", label: "Loueur", Icon: Warehouse },
  { href: "/messagerie-pro", label: "Messagerie pro", Icon: MessageSquare },
  { href: "/developer", label: "Développeur", Icon: Code2 },
] as const;

export default function DashboardGroupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card/40 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Espace démo
            </p>
            <p className="text-lg font-bold text-foreground">Tableaux de bord squelette</p>
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="Navigation squelette dashboard">
            {nav.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/80 px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
              >
                <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
