"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  Building2,
  CalendarDays,
  ClipboardList,
  ChartColumn,
  FileText,
  FolderOpen,
  Home,
  Package,
  ShieldAlert,
  Receipt,
  Shield,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import clsx from "clsx";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { hasSupabase } from "@/lib/env";

const nav = [
  { href: "/", label: "Vue d’ensemble", icon: Home },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/devis", label: "Devis", icon: FileText },
  { href: "/factures", label: "Factures", icon: Receipt },
  { href: "/depenses", label: "Dépenses", icon: Wallet },
  { href: "/rapports", label: "Rapports", icon: ChartColumn },
  { href: "/locations", label: "Locations", icon: Truck },
  { href: "/produits", label: "Produits", icon: Package },
  { href: "/chantiers", label: "Projets", icon: Building2 },
  { href: "/planification", label: "Planification", icon: CalendarDays },
  { href: "/taches", label: "Tâches", icon: ClipboardList },
  { href: "/documents", label: "Documents", icon: FolderOpen },
  { href: "/ia", label: "Assistant IA", icon: Bot },
  { href: "/logs", label: "Logs & alertes", icon: ShieldAlert },
  { href: "/admin", label: "Admin & sécurité", icon: Shield },
];

export function OpsShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    if (!hasSupabase()) return;
    try {
      await fetch("/api/auth/log-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "sign_out" }),
      });
    } catch {
      /* ignore */
    }
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] md:flex">
        <div className="flex items-center gap-2 border-b border-[var(--color-ops-border)] px-4 py-4">
          <Activity className="h-6 w-6 text-emerald-400" aria-hidden />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
              LOC INTER TP
            </div>
            <div className="text-sm text-[var(--color-ops-muted)]">Gestion / opérations</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-2">
          {nav.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "text-gray-300 hover:bg-white/5"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0 opacity-80" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--color-ops-border)] bg-[var(--color-ops-panel)]/80 px-4 py-3 backdrop-blur md:px-8">
          <h1 className="text-lg font-semibold text-white">{title}</h1>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs text-[var(--color-ops-muted)] sm:block">
              Espace privé équipe — ne pas partager
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-md border border-[var(--color-ops-border)] bg-black/20 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-white/5"
            >
              Déconnexion
            </button>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
