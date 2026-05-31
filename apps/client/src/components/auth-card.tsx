"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/Logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";

export function AuthCard({
  mode,
  nextPath = "/dashboard/client",
}: {
  mode: "login" | "register";
  nextPath?: string;
}) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const next = nextPath;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasSupabase()) {
      toast.error("Configurez Supabase dans .env.local");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Compte créé.");
          const rr = await fetch("/api/auth/resolve-redirect");
          const j = (await rr.json()) as { path?: string };
          router.push(j.path ?? next);
        } else {
          toast.success("Compte créé — vérifiez votre email pour activer le compte.");
          router.push("/auth/verify-email");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success("Connecté");
        await fetch("/api/auth/log-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "sign_in",
            metadata: { flow: "password" },
          }),
        }).catch(() => {});
        const rr = await fetch("/api/auth/resolve-redirect");
        const j = (await rr.json()) as { path?: string };
        router.push(j.path ?? next);
      }
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    if (!hasSupabase()) {
      toast.error("Configurez Supabase");
      return;
    }
    const supabase = createClient();
    const origin = window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback` },
    });
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.35,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
    <Card className="shadow-md transition-shadow hover:shadow-lg">
      <CardHeader>
        <div className="mb-4 flex justify-center">
          <Logo width={96} height={96} className="size-24 object-contain" />
        </div>
        <CardTitle>
          {mode === "login" ? "Connexion" : "Demande d’accès"}
        </CardTitle>
        <CardDescription>
          Accès réservé aux professionnels (B2B). Email / mot de passe — Google si activé côté Supabase.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          {mode === "register" && (
            <div className="space-y-2">
              <Label htmlFor="name">Nom</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <Button
            type="submit"
            className="w-full transition-transform active:scale-[0.99]"
            disabled={loading}
          >
            {loading ? "…" : mode === "login" ? "Se connecter" : "Créer l’accès"}
          </Button>
          {mode === "login" ? (
            <p className="text-center text-sm">
              <Link
                href="/forgot-password"
                className="text-primary underline underline-offset-4 hover:text-primary/90"
              >
                Mot de passe oublié ?
              </Link>
            </p>
          ) : null}
        </form>
        <div className="relative my-6 text-center text-xs text-muted-foreground">
          <span className="bg-card px-2 relative z-10">ou</span>
          <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full transition-transform active:scale-[0.99]"
          onClick={google}
        >
          Continuer avec Google
        </Button>
      </CardContent>
    </Card>
    </motion.div>
  );
}
