import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "./contact-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VENDEE_DEFAULT_CITIES } from "@/lib/vendee/constants";
import {
  getContactEmailDisplay,
  VENDEE_PHONE_DISPLAY,
  VENDEE_PHONE_TEL,
} from "@/lib/vendee/contact-info";

export const metadata: Metadata = {
  title: "Contact & zone d’intervention",
  description:
    "Contactez-nous pour une location BTP en Vendée : Les Sables, La Roche, Challans, livraison et devis rapide.",
};

export default function ContactPage() {
  const emailDisplay = getContactEmailDisplay();
  const mailto = `mailto:${emailDisplay}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-primary">
        Vendée & alentours
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Contact
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Une question sur une machine, une livraison ou un devis ? Écrivez-nous — nous
        répondons vite, sans formulaire interminable.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <Card className="border-primary/15">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Phone className="size-4 text-primary" aria-hidden />
              Téléphone
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a
              href={VENDEE_PHONE_TEL}
              className="text-lg font-semibold text-primary hover:underline"
            >
              {VENDEE_PHONE_DISPLAY}
            </a>
            <p className="mt-1 text-xs text-muted-foreground">
              Lun.–Ven. 8h–18h (indicatif)
            </p>
          </CardContent>
        </Card>
        <Card className="border-primary/15">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="size-4 text-primary" aria-hidden />
              Email
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a
              href={mailto}
              className="font-medium text-primary hover:underline break-all"
            >
              {emailDisplay}
            </a>
            <p className="mt-1 text-xs text-muted-foreground">
              Définissez <code className="text-xs">NEXT_PUBLIC_CONTACT_EMAIL</code> pour
              l’affichage public.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 border-dashed">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="size-4 text-primary" aria-hidden />
            Zone couverte
          </CardTitle>
          <CardDescription>
            Livraison et mise à disposition sur tout le département et périphérie
            (Loire-Atlantique, Deux-Sèvres selon distance).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Villes fréquentes :{" "}
            <span className="text-foreground font-medium">
              {VENDEE_DEFAULT_CITIES.join(" · ")} et alentours
            </span>
            .
          </p>
        </CardContent>
      </Card>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle>Envoyer un message</CardTitle>
          <CardDescription>
            Configuration requise : <code className="text-xs">RESEND_API_KEY</code>{" "}
            et <code className="text-xs">CONTACT_INBOX</code> dans les variables
            d’environnement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContactForm />
        </CardContent>
      </Card>

      <p className="mt-10 text-center text-sm text-muted-foreground">
        <Link href="/catalogue" className="text-primary font-medium hover:underline">
          Voir le catalogue
        </Link>
        {" · "}
        <Link href="/" className="hover:underline">
          Accueil
        </Link>
      </p>
    </div>
  );
}
