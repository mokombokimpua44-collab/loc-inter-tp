"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogIn, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";
import { cn } from "@/lib/utils";

type SiteHeaderAuthProps = {
  className?: string;
  /** Boutons lisibles sur fond bleu en-tête */
  tone?: "default" | "onPrimary";
};

export function SiteHeaderAuth({
  className,
  tone = "default",
}: SiteHeaderAuthProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [platformAdmin, setPlatformAdmin] = useState(false);

  useEffect(() => {
    if (!hasSupabase()) {
      const id = window.setTimeout(() => setReady(true), 0);
      return () => window.clearTimeout(id);
    }
    const supabase = createClient();
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      const u = auth.user;
      setEmail(u?.email ?? null);
      if (u?.id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", u.id)
          .maybeSingle();
        setPlatformAdmin(prof?.role === "admin");
      } else {
        setPlatformAdmin(false);
      }
      setReady(true);
    }
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
      const uid = session?.user?.id;
      if (!uid) {
        setPlatformAdmin(false);
        return;
      }
      void supabase
        .from("profiles")
        .select("role")
        .eq("id", uid)
        .maybeSingle()
        .then(({ data }) => setPlatformAdmin(data?.role === "admin"));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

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
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
    setEmail(null);
  }

  const onPrimary = tone === "onPrimary";

  if (!ready) {
    return (
      <span
        className={cn(
          "inline-block h-8 w-16 rounded-md animate-pulse",
          onPrimary ? "bg-white/25" : "bg-muted/60",
          className
        )}
      />
    );
  }

  if (email) {
    return (
      <div className={cn("flex items-center gap-1 sm:gap-2", className)}>
        <span
          className={cn(
            "hidden max-w-[10rem] truncate text-xs sm:inline",
            onPrimary ? "text-white/75" : "text-muted-foreground"
          )}
        >
          <User className="inline size-3.5 -translate-y-px mr-1" aria-hidden />
          {email}
        </span>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className={cn(
            "hidden sm:inline-flex",
            onPrimary &&
              "text-white hover:bg-white/12 hover:text-white dark:hover:bg-white/12"
          )}
        >
          <Link href="/account">Compte</Link>
        </Button>
        {platformAdmin ? (
          <Button
            asChild
            variant="secondary"
            size="sm"
            className={cn(
              "hidden md:inline-flex",
              onPrimary &&
                "border-0 bg-white/15 text-white hover:bg-white/25 dark:bg-white/15 dark:hover:bg-white/25"
            )}
          >
            <Link href="/admin/platform">Plateforme</Link>
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "gap-1 transition-transform active:scale-[0.98]",
            onPrimary &&
              "border-white/40 bg-white/5 text-white hover:bg-white/15 dark:border-white/40 dark:bg-white/5 dark:hover:bg-white/15"
          )}
          onClick={() => void signOut()}
        >
          <LogOut className="size-3.5" />
          <span className="hidden sm:inline">Déconnexion</span>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className={cn(
          "transition-transform active:scale-[0.98]",
          onPrimary &&
            "text-white hover:bg-white/12 hover:text-white dark:hover:bg-white/12"
        )}
      >
        <Link href="/login">
          <LogIn className="size-3.5 sm:mr-1" />
          <span className="hidden sm:inline">Connexion</span>
        </Link>
      </Button>
      <Button
        asChild
        variant="cta"
        size="sm"
        className="hidden min-h-10 px-3 text-sm font-semibold sm:inline-flex transition-transform active:scale-[0.98]"
      >
        <Link href="/register">S’inscrire</Link>
      </Button>
    </div>
  );
}
