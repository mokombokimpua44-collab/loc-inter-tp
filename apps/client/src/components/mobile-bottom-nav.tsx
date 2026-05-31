"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Building2, Home, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Accueil", Icon: Home, match: (p: string) => p === "/" },
  {
    href: "/catalogue",
    label: "Recherche",
    Icon: Search,
    match: (p: string) => p.startsWith("/catalogue"),
  },
  {
    href: "/btp-company",
    label: "Démo",
    Icon: Building2,
    match: (p: string) =>
      p.startsWith("/btp-company") ||
      p.startsWith("/site-manager") ||
      p.startsWith("/rental-company") ||
      p.startsWith("/developer"),
  },
  {
    href: "/dashboard/client",
    label: "Résa.",
    Icon: CalendarDays,
    match: (p: string) =>
      p.startsWith("/dashboard/client") || p.startsWith("/devis"),
  },
  {
    href: "/account",
    label: "Profil",
    Icon: UserRound,
    match: (p: string) =>
      p.startsWith("/account") ||
      p.startsWith("/login") ||
      p.startsWith("/register"),
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname() ?? "";
  const reduceMotion = useReducedMotion();

  return (
    <motion.nav
      className="fixed right-0 bottom-0 left-0 z-50 flex h-[72px] items-stretch justify-around border-t border-white/10 bg-background/92 pb-[env(safe-area-inset-bottom,0px)] text-card-foreground shadow-[0_-8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/80 md:hidden"
      aria-label="Navigation principale mobile"
      initial={reduceMotion ? false : { y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 32, delay: reduceMotion ? 0 : 0.05 }}
    >
      {items.map(({ href, label, Icon, match }, idx) => {
        const active = match(pathname);
        return (
          <motion.div
            key={href}
            className="flex flex-1"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reduceMotion ? 0 : 0.07 + idx * 0.05,
              type: "spring",
              stiffness: 420,
              damping: 28,
            }}
          >
            <Link
              href={href}
              className={cn(
                "flex min-h-[56px] min-w-[56px] flex-1 flex-col items-center justify-center gap-1 px-2 text-center transition-colors",
                active
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.span
                className="flex flex-col items-center gap-1"
                whileTap={reduceMotion ? undefined : { scale: 0.92 }}
              >
                <Icon
                  className="size-7 shrink-0"
                  strokeWidth={active ? 2.25 : 2}
                  aria-hidden
                />
                <span className="max-w-full truncate text-sm font-medium leading-tight sm:text-lg">
                  {label}
                </span>
              </motion.span>
            </Link>
          </motion.div>
        );
      })}
    </motion.nav>
  );
}
