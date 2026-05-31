"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_PARTY_BTP, DEMO_PARTY_LOUEUR } from "@/lib/pro-messaging/party";

type ThreadListItem = {
  id: string;
  title: string;
  tenantId: string;
  updatedAt: string;
  participantAId: string;
  participantBId: string;
  messages: { body: string; createdAt: string }[];
  safetyAcks: { id: string }[];
  _count: { messages: number; offers: number };
};

export function ProMessagingInboxClient({ initialPartyId }: { initialPartyId: string }) {
  const [partyId, setPartyId] = useState(initialPartyId);
  const [threads, setThreads] = useState<ThreadListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/pro/messaging/threads", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { partyId: string; threads: ThreadListItem[] };
      setPartyId(data.partyId);
      setThreads(data.threads);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setDemoParty(next: typeof DEMO_PARTY_LOUEUR | typeof DEMO_PARTY_BTP) {
    await fetch("/api/pro/messaging/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partyId: next }),
    });
    await load();
  }

  async function createThread() {
    if (title.trim().length < 2) return;
    const peer =
      partyId === DEMO_PARTY_LOUEUR ? DEMO_PARTY_BTP : partyId === DEMO_PARTY_BTP ? DEMO_PARTY_LOUEUR : null;
    if (!peer) {
      window.alert("Création de fil réservée au mode démo (loueur / BTP) ou précisez un interlocuteur côté API.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/pro/messaging/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), peerPartyId: peer }),
      });
      if (res.ok) {
        const data = (await res.json()) as { thread: { id: string } };
        setTitle("");
        window.location.href = `/messagerie-pro/${data.thread.id}`;
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Messagerie professionnelle</h1>
        <p className="max-w-2xl text-muted-foreground text-sm leading-relaxed">
          Fil B2B distinct du chat public / IA : offres structurées, notifications, devis PDF via le pipeline{" "}
          <code className="rounded bg-muted px-1 text-xs">/devis</code>.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card/60 p-4 text-sm">
        <span className="text-muted-foreground">Perspective démo :</span>
        <Button
          type="button"
          size="sm"
          variant={partyId === DEMO_PARTY_LOUEUR ? "default" : "outline"}
          onClick={() => void setDemoParty(DEMO_PARTY_LOUEUR)}
        >
          Loueur
        </Button>
        <Button
          type="button"
          size="sm"
          variant={partyId === DEMO_PARTY_BTP ? "default" : "outline"}
          onClick={() => void setDemoParty(DEMO_PARTY_BTP)}
        >
          Entreprise BTP
        </Button>
        {partyId !== DEMO_PARTY_LOUEUR && partyId !== DEMO_PARTY_BTP && (
          <span className="text-xs text-muted-foreground">Session : {partyId.slice(0, 10)}…</span>
        )}
      </div>

      <section className="rounded-2xl border border-dashed border-primary/25 bg-primary/5 p-6 space-y-3">
        <p className="font-semibold text-sm">Nouveau fil</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Objet du fil (ex. Nacelle 12 m — chantier X)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:max-w-md"
          />
          <Button type="button" onClick={createThread} disabled={creating || title.trim().length < 2}>
            {creating ? <Loader2 className="size-4 animate-spin" /> : <MessageSquarePlus className="size-4" />}
            Créer
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Chaque participant doit valider la bannière sécurité avant d’écrire ou d’envoyer une offre.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fils</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Chargement…
          </p>
        ) : threads.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun fil — créez-en un ou lancez le seed squelette.</p>
        ) : (
          <ul className="space-y-2">
            {threads.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/messagerie-pro/${t.id}`}
                  className="block rounded-xl border bg-card px-4 py-3 transition hover:border-primary/40 hover:bg-primary/5"
                >
                  <div className="flex justify-between gap-2">
                    <p className="font-medium">{t.title}</p>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(new Date(t.updatedAt), "d MMM", { locale: fr })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                    {t.messages[0]?.body ?? "Pas encore de message."}
                  </p>
                  {t.safetyAcks.length === 0 && (
                    <p className="text-xs text-amber-700 mt-2">Bannière sécurité à valider pour votre compte</p>
                  )}
                  {t._count.offers > 0 && (
                    <p className="text-xs text-primary mt-1">{t._count.offers} offre(s)</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
