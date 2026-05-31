"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { FileText, Loader2, Paperclip, Send } from "lucide-react";
import { ProMessagingSafetyBanner } from "@/components/pro-messaging/pro-messaging-safety-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type OfferRow = {
  id: string;
  status: string;
  amountTtcCents: number;
  durationDays: number;
  responseDeadlineAt: string;
  authorPartyId: string;
  devisQuoteId: string | null;
  devisShareToken: string | null;
  paymentLinkUrl: string | null;
  templateCode: string | null;
  escrowOffered: boolean;
  createdAt: string;
};

type MsgRow = {
  id: string;
  body: string;
  senderPartyId: string;
  createdAt: string;
  attachments?: unknown;
};

type ThreadHead = {
  id: string;
  title: string;
  tenantId: string;
  participantAId: string;
  participantBId: string;
  updatedAt: string;
};

const BTP_TEMPLATES = [
  { code: "btp_location_simple", label: "Location matériel (standard)" },
  { code: "ao_lot", label: "Réponse lot marché public" },
  { code: "sous_traitance", label: "Sous-traitance / prestation" },
  { code: "custom", label: "Personnalisé" },
] as const;

export function ProMessagingThreadClient({
  threadId,
  initialPartyId,
}: {
  threadId: string;
  initialPartyId: string;
}) {
  const [partyId, setPartyId] = useState(initialPartyId);
  const [thread, setThread] = useState<ThreadHead | null>(null);
  const [messages, setMessages] = useState<MsgRow[]>([]);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [mySafetyAck, setMySafetyAck] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [amountEur, setAmountEur] = useState("1200");
  const [durationDays, setDurationDays] = useState(7);
  const [templateCode, setTemplateCode] = useState<string>(BTP_TEMPLATES[0]!.code);
  const [escrowOffered, setEscrowOffered] = useState(false);
  const [offerBusy, setOfferBusy] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/pro/messaging/threads/${threadId}`, { cache: "no-store" });
    if (!res.ok) {
      setError("Impossible de charger le fil.");
      setLoading(false);
      return;
    }
    const data = (await res.json()) as {
      partyId: string;
      thread: ThreadHead;
      messages: MsgRow[];
      offers: OfferRow[];
      mySafetyAck: boolean;
    };
    setPartyId(data.partyId);
    setThread(data.thread);
    setMessages(data.messages);
    setOffers(data.offers);
    setMySafetyAck(data.mySafetyAck);
    setError(null);
    setLoading(false);
  }, [threadId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function acknowledgeSafety() {
    setSafetyBusy(true);
    try {
      const res = await fetch(`/api/pro/messaging/threads/${threadId}/safety`, { method: "POST" });
      if (res.ok) await refresh();
    } finally {
      setSafetyBusy(false);
    }
  }

  async function sendMessage() {
    if (!body.trim() || !mySafetyAck) return;
    setSending(true);
    try {
      const res = await fetch(`/api/pro/messaging/threads/${threadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), attachments: [] }),
      });
      if (res.status === 403) {
        setError("Validez d’abord la bannière sécurité.");
        return;
      }
      if (!res.ok) {
        setError("Envoi impossible.");
        return;
      }
      setBody("");
      await refresh();
    } finally {
      setSending(false);
    }
  }

  async function sendOffer() {
    if (!mySafetyAck) return;
    const euros = Number(amountEur.replace(",", "."));
    if (!Number.isFinite(euros) || euros <= 0) return;
    setOfferBusy(true);
    try {
      const res = await fetch(`/api/pro/messaging/threads/${threadId}/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountTtcCents: Math.round(euros * 100),
          durationDays,
          responseDeadlineHours: 72,
          templateCode,
          escrowOffered,
        }),
      });
      if (res.status === 403) {
        setError("Validez d’abord la bannière sécurité.");
        return;
      }
      if (!res.ok) {
        setError("Offre refusée par le serveur.");
        return;
      }
      await refresh();
    } finally {
      setOfferBusy(false);
    }
  }

  async function acceptOffer(offerId: string) {
    setOfferBusy(true);
    try {
      const res = await fetch(`/api/pro/messaging/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      const data = (await res.json()) as { error?: string; warning?: string };
      if (!res.ok) {
        setError(data.error ?? "Acceptation impossible.");
        return;
      }
      if (data.warning) setError(data.warning);
      else setError(null);
      await refresh();
    } finally {
      setOfferBusy(false);
    }
  }

  async function declineOffer(offerId: string) {
    setOfferBusy(true);
    try {
      const res = await fetch(`/api/pro/messaging/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decline" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Déclin impossible.");
        return;
      }
      setError(null);
      await refresh();
    } finally {
      setOfferBusy(false);
    }
  }

  const sortedOffers = useMemo(() => {
    return [...offers].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [offers]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-12">
        <Loader2 className="size-5 animate-spin" />
        Chargement du fil…
      </div>
    );
  }

  if (!thread) {
    return <p className="text-destructive">{error ?? "Fil introuvable."}</p>;
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="text-sm text-amber-800 dark:text-amber-200" role="status">
          {error}
        </p>
      )}

      <ProMessagingSafetyBanner
        acknowledged={mySafetyAck}
        busy={safetyBusy}
        onAcknowledge={acknowledgeSafety}
      />

      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{thread.title}</h1>
        <p className="text-sm text-muted-foreground">
          Vue partie <code className="rounded bg-muted px-1 text-xs">{partyId}</code>
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Messages</h2>
          <div className="rounded-2xl border bg-card divide-y max-h-[480px] overflow-y-auto">
            {messages.length === 0 && (
              <p className="p-4 text-sm text-muted-foreground">Aucun message pour l’instant.</p>
            )}
            {messages.map((m) => (
              <div key={m.id} className="p-4 text-sm">
                <p className="text-xs text-muted-foreground mb-1">
                  {m.senderPartyId === partyId ? "Vous" : "Partenaire"} —{" "}
                  {format(new Date(m.createdAt), "d MMM yyyy HH:mm", { locale: fr })}
                </p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Textarea
              placeholder={mySafetyAck ? "Votre message…" : "Validez la bannière sécurité pour écrire."}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={!mySafetyAck}
              rows={4}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={sendMessage} disabled={!mySafetyAck || sending || !body.trim()}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Envoyer
              </Button>
              <Button type="button" variant="outline" disabled title="V2 — upload pièces jointes à brancher">
                <Paperclip className="size-4" />
                Pièce jointe
              </Button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Offres structurées</h2>
          <div className="rounded-2xl border border-dashed border-primary/25 bg-primary/5 p-4 space-y-3 text-sm">
            <p className="font-medium">Nouvelle offre</p>
            <div className="grid gap-2">
              <label className="text-xs text-muted-foreground">Montant TTC (€)</label>
              <Input
                type="text"
                inputMode="decimal"
                value={amountEur}
                onChange={(e) => setAmountEur(e.target.value)}
                disabled={!mySafetyAck}
              />
              <label className="text-xs text-muted-foreground">Durée (jours)</label>
              <Input
                type="number"
                min={1}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                disabled={!mySafetyAck}
              />
              <label className="text-xs text-muted-foreground">Template métier (V2)</label>
              <select
                className={cn(
                  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs",
                  !mySafetyAck && "opacity-50"
                )}
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                disabled={!mySafetyAck}
              >
                {BTP_TEMPLATES.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={escrowOffered}
                  onChange={(e) => setEscrowOffered(e.target.checked)}
                  disabled={!mySafetyAck}
                />
                Proposer séquestre / garantie (V2 — hors MVP)
              </label>
            </div>
            <Button type="button" size="sm" onClick={sendOffer} disabled={!mySafetyAck || offerBusy}>
              {offerBusy ? <Loader2 className="size-4 animate-spin" /> : null}
              Publier l’offre
            </Button>
          </div>

          <ul className="space-y-3">
            {sortedOffers.map((o) => (
              <li
                key={o.id}
                className={cn(
                  "rounded-xl border bg-card p-4 transition-all duration-200",
                  "hover:border-primary/35 hover:shadow-md"
                )}
              >
                <div className="flex justify-between gap-2">
                  <p className="text-xs uppercase text-muted-foreground">{o.status}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(o.responseDeadlineAt), "d MMM HH:mm", { locale: fr })}
                  </p>
                </div>
                <p className="text-lg font-semibold text-primary mt-1">
                  {(o.amountTtcCents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                </p>
                <p className="text-sm text-muted-foreground">{o.durationDays} jours — auteur : {o.authorPartyId}</p>
                {o.templateCode && (
                  <p className="text-xs text-muted-foreground mt-1">Template : {o.templateCode}</p>
                )}
                {o.escrowOffered && (
                  <p className="text-xs text-amber-700 mt-1">Séquestre proposé (indicatif)</p>
                )}
                {o.authorPartyId !== partyId && (o.status === "sent" || o.status === "countered") && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => acceptOffer(o.id)}
                      disabled={offerBusy || !mySafetyAck}
                    >
                      Accepter & générer devis
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => declineOffer(o.id)}
                      disabled={offerBusy || !mySafetyAck}
                    >
                      Décliner
                    </Button>
                  </div>
                )}
                {(o.status === "devis_generated" || o.status === "accepted") && o.devisQuoteId && o.devisShareToken && (
                  <div className="mt-3 flex flex-wrap gap-2 text-sm">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/devis/${o.devisQuoteId}?t=${encodeURIComponent(o.devisShareToken)}`}>
                        <FileText className="size-4" />
                        Devis public
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={`/api/devis/${o.devisQuoteId}/pdf?t=${encodeURIComponent(o.devisShareToken)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        PDF
                      </a>
                    </Button>
                    {o.paymentLinkUrl && (
                      <Button variant="default" size="sm" asChild>
                        <a href={o.paymentLinkUrl} target="_blank" rel="noreferrer">
                          Lien paiement (stub)
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
