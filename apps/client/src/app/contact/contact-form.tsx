"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function fireContactTelemetry(data: Record<string, unknown>) {
    try {
      // Fire-and-forget, no PII: only lengths/booleans.
      void fetch("/api/telemetry/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "chat_handoff_click",
          payload: { surface: "contact_form", ...data },
        }),
        keepalive: true,
      });
    } catch {
      /* ignore */
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    const fd = new FormData(e.currentTarget);
    try {
      const name = String(fd.get("name") ?? "");
      const email = String(fd.get("email") ?? "");
      const phone = String(fd.get("phone") ?? "");
      const message = String(fd.get("message") ?? "");
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Envoi impossible");
      fireContactTelemetry({
        action: "contact_submit",
        has_phone: phone.trim().length > 0,
        message_chars: message.length,
      });
      setOk(true);
      e.currentTarget.reset();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  if (ok) {
    return (
      <p className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-6 text-center text-sm">
        Message envoyé. Nous vous répondons sous 24 h ouvrées.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {err && (
        <p className="text-sm text-destructive" role="alert">
          {err}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nom / société</Label>
          <Input id="name" name="name" required autoComplete="name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Téléphone (optionnel)</Label>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Votre demande</Label>
        <Textarea
          id="message"
          name="message"
          required
          minLength={10}
          rows={5}
          placeholder="Matériel recherché, dates, ville de chantier…"
          className="min-h-[120px] resize-y"
        />
      </div>
      <Button
        type="submit"
        className="w-full sm:w-auto"
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? "Envoi…" : "Envoyer"}
      </Button>
    </form>
  );
}
