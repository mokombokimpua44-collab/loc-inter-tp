"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ToolCard } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildCatalogueApiQuery, buildCatalogueBrowserPath } from "@/lib/catalogue/query";
import { persistChantier } from "@/lib/chantier/chantier-storage";
import type { Tool, ToolCategory } from "@/lib/database.types";
import { hasSupabase } from "@/lib/env";
import { springSoft } from "@/lib/motion/motion-tokens";
import { createClient } from "@/lib/supabase/client";

export function CatalogueClient({
  initial,
  q,
  ville,
  start,
  end,
  category,
  tenantId,
}: {
  initial: Tool[];
  q?: string;
  ville?: string;
  start?: string;
  end?: string;
  category?: ToolCategory;
  tenantId: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Tool[]>(initial);
  const [offset, setOffset] = useState(initial.length);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(initial.length < 12);
  const reduceMotion = useReducedMotion();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    persistChantier({ q, ville, start, end });
  }, [q, ville, start, end]);

  const refetchFirstPage = useCallback(async () => {
    const qs = buildCatalogueApiQuery({
      offset: 0,
      limit: 12,
      q,
      category,
      ville,
      start,
      end,
    });
    const res = await fetch(`/api/catalogue?${qs}`);
    const data = (await res.json()) as { tools?: Tool[] };
    const first = data.tools ?? [];
    queueMicrotask(() => {
      setItems(first);
      setOffset(first.length);
      setDone(first.length < 12);
    });
  }, [q, category, ville, start, end]);

  useEffect(() => {
    if (!hasSupabase() || !tenantId) return;
    const supabase = createClient();
    const channel = supabase
      .channel("catalogue-tools-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tools",
          filter: `tenant_id=eq.${tenantId}`,
        },
        () => {
          void refetchFirstPage();
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [tenantId, refetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || done) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const qs = buildCatalogueApiQuery({
        offset,
        limit: 12,
        q,
        category,
        ville,
        start,
        end,
      });
      const res = await fetch(`/api/catalogue?${qs}`);
      const data = (await res.json()) as { tools?: Tool[] };
      const next = data.tools ?? [];
      if (next.length < 12) setDone(true);
      setItems((prev) => [...prev, ...next]);
      setOffset((o) => o + next.length);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [offset, q, category, ville, start, end, done]);

  useEffect(() => {
    if (done || loading) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "280px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [done, loading, loadMore]);

  const catValue: ToolCategory | "all" = category ?? "all";

  const chantierPrefill =
    (q && q.trim()) || (ville && ville.trim()) || start || end
      ? { q, ville, start, end }
      : undefined;

  const showChantierBar = Boolean(
    (q && q.trim()) || (ville && ville.trim()) || start || end
  );

  return (
    <motion.div
      className="mt-8 space-y-8"
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...springSoft,
        delay: reduceMotion ? 0 : 0.08,
      }}
    >
      {showChantierBar ? (
        <p className="rounded-lg border border-border/80 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Contexte chantier</span>
          {q?.trim() ? ` · Recherche : ${q.trim()}` : null}
          {ville?.trim() ? ` · Zone : ${ville.trim()}` : null}
          {start && end ? ` · ${start} → ${end}` : start ? ` · À partir du ${start}` : null}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <Select
          value={catValue}
          onValueChange={(v) => {
            if (!v) return;
            const next: ToolCategory | "all" =
              v === "all" ? "all" : (v as ToolCategory);
            router.replace(
              buildCatalogueBrowserPath({
                q,
                category: next,
                ville,
                start,
                end,
              }),
              { scroll: false }
            );
          }}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            <SelectItem value="btp">BTP</SelectItem>
            <SelectItem value="plomberie">Plomberie</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((t, i) => (
          <ToolCard key={t.id} tool={t} index={i} chantierPrefill={chantierPrefill} />
        ))}
      </div>
      {!done && <div ref={sentinelRef} className="h-4 w-full shrink-0" aria-hidden />}
      {!done && (
        <div className="flex justify-center">
          <motion.div
            whileHover={reduceMotion ? undefined : { scale: 1.03 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          >
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => void loadMore()}
            >
              {loading ? "Chargement…" : "Charger plus"}
            </Button>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
