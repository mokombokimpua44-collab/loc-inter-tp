"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function SendModal({
  defaultEmail,
  defaultPhone,
}: {
  defaultEmail?: string;
  defaultPhone?: string;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [subject, setSubject] = useState("Synthèse — facturation");
  const [body, setBody] = useState("Bonjour, veuillez trouver votre facture.");
  const [loading, setLoading] = useState<null | "email" | "sms">(null);

  async function send(kind: "email" | "sms") {
    setLoading(kind);
    try {
      if (kind === "email") {
        const res = await fetch("/api/send/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: email, subject, html: `<p>${body}</p>` }),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error ?? "Erreur");
        toast.success("Email envoyé");
      } else {
        const res = await fetch("/api/send/sms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: phone, body: `${subject} — ${body}` }),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error ?? "Erreur");
        toast.success("SMS envoyé");
      }
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec");
    } finally {
      setLoading(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="secondary" type="button" onClick={() => setOpen(true)}>
        Envoyer Email / SMS
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Envoi client</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="em">Email</Label>
            <Input
              id="em"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ph">Téléphone (E.164, ex +336…)</Label>
            <Input
              id="ph"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="su">Sujet</Label>
            <Input
              id="su"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="bo">Message</Label>
            <Textarea
              id="bo"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={loading !== null}
              onClick={() => send("email")}
            >
              {loading === "email" ? "…" : "Email"}
            </Button>
            <Button
              type="button"
              disabled={loading !== null}
              onClick={() => send("sms")}
            >
              {loading === "sms" ? "…" : "SMS"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
