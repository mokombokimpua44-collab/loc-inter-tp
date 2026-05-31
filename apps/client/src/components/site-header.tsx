"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HardHat,
  LayoutDashboard,
  Menu,
  Phone,
  ShoppingBag,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTenantOptional } from "@/components/tenant-provider";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { publicBrandName } from "@/lib/branding/public-brand";
import { cn } from "@/lib/utils";
import {
  VENDEE_PHONE_DISPLAY,
  VENDEE_PHONE_TEL,
} from "@/lib/vendee/contact-info";
import { SiteHeaderAuth } from "@/components/site-header-auth";
import { Logo } from "@/components/ui/Logo";

/**
 * Liens de navigation principale — toujours visibles, traités comme pages
 * "produit" (Catalogue / Services / Contact). Inchangés au niveau routes.
 */
const mainLinks = [
  { href: "/catalogue", label: "Catalogue" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
] as const;

/**
 * Liens "métiers" — badges BTP / Plomberie. À partir de `xl` dans la barre du haut
 * pour éviter la cohabitation trop serrée avec Catalogue / Contact sur tablette.
 * Toujours présents dans le menu mobile (feuille).
 */
const tradeLinks: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
  /** ton dominant du badge */
  tone: "warm" | "cool";
}> = [
  { href: "/btp", label: "BTP", icon: HardHat, tone: "warm" },
  { href: "/plomberie", label: "Plomberie", icon: Wrench, tone: "cool" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const tenant = useTenantOptional();
  const productName = tenant
    ? publicBrandName(tenant.branding, tenant.name)
    : PUBLIC_BRAND_NAME;
  const tagline = "Location Matériel BTP";

  return (
    <header
      className={cn(
        "brand-bg-gradient-warm brand-edge-bottom",
        "sticky top-0 z-50 text-white"
      )}
    >
      {/* Halo lumineux qui balaie le header — coupé par reduce-motion (CSS). */}
      <div
        aria-hidden
        className="brand-bg-shine pointer-events-none absolute inset-0 mix-blend-screen"
      />
      <div
        className={cn(
          "relative mx-auto min-h-16 max-w-6xl min-w-0 px-4 py-2 sm:min-h-[72px] sm:py-0",
          "flex items-center justify-between gap-2 sm:gap-3",
          "md:grid md:grid-cols-[minmax(0,auto)_minmax(0,1fr)_minmax(0,auto)] md:items-center md:gap-x-3 md:gap-y-0"
        )}
      >
        <Link
          href="/"
          aria-label={`${productName} — ${tagline}, accueil`}
          className="group/brand flex min-w-0 max-w-[min(13rem,46vw)] shrink-0 items-center gap-2.5 font-semibold tracking-tight sm:max-w-[min(16rem,40vw)] md:justify-self-start lg:max-w-none"
        >
          <span
            className={cn(
              "relative flex size-12 shrink-0 items-center justify-center rounded-xl sm:size-14",
              "bg-white/10 ring-1 ring-white/25 backdrop-blur-sm",
              "shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]",
              "transition-transform duration-300 group-hover/brand:scale-[1.04]"
            )}
          >
            <Logo
              width={40}
              height={40}
              className="size-9 object-contain sm:size-10"
            />
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-base font-extrabold uppercase tracking-[0.12em] text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.25)]">
              {productName}
            </span>
            <span className="hidden max-w-[16rem] truncate text-[11px] font-medium uppercase tracking-[0.18em] text-amber-200/95 lg:inline">
              {tagline}
            </span>
          </span>
        </Link>

        <nav
          className={cn(
            "hidden min-h-0 min-w-0 w-full items-center justify-center gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap",
            "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
            "md:flex md:justify-self-stretch md:px-1"
          )}
        >
          {mainLinks.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative shrink-0 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                  "text-white/90 hover:text-white",
                  "hover:bg-white/10",
                  active &&
                    "bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                )}
              >
                {l.label}
                {active ? (
                  <span
                    aria-hidden
                    className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-amber-300"
                  />
                ) : null}
              </Link>
            );
          })}

          <div className="hidden items-center gap-1 xl:flex">
            <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-white/15" />
            {tradeLinks.map(({ href, label, icon: Icon, tone }) => {
              const active = pathname === href;
              const warm =
                "border-amber-300/40 bg-amber-400/15 text-amber-100 hover:bg-amber-400/25";
              const cool =
                "border-sky-300/40 bg-sky-400/15 text-sky-100 hover:bg-sky-400/25";
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider",
                    "transition-all duration-200 hover:-translate-y-px hover:shadow-[0_4px_14px_-6px_rgba(0,0,0,0.45)]",
                    tone === "warm" ? warm : cool,
                    active &&
                      (tone === "warm"
                        ? "ring-2 ring-amber-300/60"
                        : "ring-2 ring-sky-300/60")
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="flex shrink-0 items-center justify-end gap-2 md:justify-self-end">
          <SiteHeaderAuth tone="onPrimary" className="flex shrink-0" />

          <Button
            asChild
            variant="outline"
            className={cn(
              "hidden min-h-11 border-white/30 bg-white/10 px-3 text-base font-semibold text-white",
              "hover:bg-white/20 hover:text-white md:inline-flex"
            )}
          >
            <Link
              href="/dashboard/client"
              className="inline-flex items-center gap-2"
            >
              <ShoppingBag className="size-4 shrink-0" aria-hidden />
              Panier
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            className={cn(
              "hidden min-h-11 border-white/30 bg-white/10 px-3 text-base font-semibold text-white",
              "hover:bg-white/20 hover:text-white lg:inline-flex"
            )}
          >
            <Link href="/dashboard" className="inline-flex items-center gap-2">
              <LayoutDashboard className="size-4 shrink-0" aria-hidden />
              Console
            </Link>
          </Button>

          <Button
            asChild
            variant="cta"
            className={cn(
              "brand-cta-gradient hidden min-h-11 px-4 text-base font-semibold text-white",
              "border-amber-300/40 ring-1 ring-amber-200/30 md:inline-flex"
            )}
          >
            <Link href="/catalogue">Réserver</Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="md:hidden border-white/35 bg-white/10 text-white hover:bg-white/20"
              onClick={() => setOpen(true)}
            >
              <Menu className="size-5" />
              <span className="sr-only">Menu</span>
            </Button>
            <SheetContent side="right" className="w-[min(100%,20rem)]">
              <SheetHeader>
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-2">
                <Button
                  asChild
                  variant="cta"
                  className="brand-cta-gradient min-h-12 w-full text-base font-semibold text-white"
                >
                  <Link href="/catalogue" onClick={() => setOpen(false)}>
                    Réserver maintenant
                  </Link>
                </Button>
                {[...mainLinks, ...tradeLinks, { href: "/dashboard", label: "Console" }].map(
                  (l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
                    >
                      {l.label}
                    </Link>
                  )
                )}
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
                >
                  Connexion
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
                >
                  Demander un accès
                </Link>
                <Link
                  href="/forgot-password"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-base font-medium text-muted-foreground hover:bg-muted"
                >
                  Mot de passe oublié
                </Link>
                <a
                  href={VENDEE_PHONE_TEL}
                  onClick={() => setOpen(false)}
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-3 text-base font-semibold text-foreground"
                >
                  <Phone className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="tabular-nums">{VENDEE_PHONE_DISPLAY}</span>
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
