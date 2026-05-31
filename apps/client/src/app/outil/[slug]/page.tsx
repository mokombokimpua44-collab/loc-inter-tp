import Link from "next/link";
import { notFound } from "next/navigation";
import { OutilChantierBanner } from "@/components/chantier/outil-chantier-banner";
import { OutilGallery } from "@/components/outil-gallery";
import { OutilReservePrimaryCta } from "@/components/outil/outil-reserve-primary-cta";
import { PaymentSplit } from "@/components/payment-split";
import { ToolAvailabilitySection } from "@/components/planning/tool-availability-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAvailabilitySummary } from "@/lib/data/availability";
import { getToolBySlug } from "@/lib/data/tools";
import { formatEUR } from "@/lib/constants";
import { hasSupabase } from "@/lib/env";
import { categoryLabel } from "@/lib/listing/btp-categories";
import { createClient } from "@/lib/supabase/server";

export default async function OutilPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();

  const summary = await getAvailabilitySummary(tool.id);

  let canBlockDates = false;
  if (hasSupabase() && tool.tenant_id) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.role === "admin") {
        canBlockDates = true;
      } else if (tool.owner_id === user.id) {
        canBlockDates = true;
      } else {
        const { data: membership } = await supabase
          .from("tenant_memberships")
          .select("role")
          .eq("tenant_id", tool.tenant_id)
          .eq("user_id", user.id)
          .maybeSingle();
        if (
          membership?.role &&
          ["owner", "admin", "staff", "loueur"].includes(membership.role)
        ) {
          canBlockDates = true;
        }
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <OutilChantierBanner />
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <OutilGallery title={tool.title} images={tool.images} />
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{categoryLabel(tool.category)}</Badge>
            {tool.subcategory && (
              <Badge variant="secondary">{tool.subcategory}</Badge>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-bold">{tool.title}</h1>
          <p className="mt-3 text-muted-foreground">{tool.description}</p>
          <p className="mt-6 text-3xl font-bold text-primary">
            {formatEUR(tool.price_per_day_cents)}
            <span className="text-base font-normal text-muted-foreground">
              {" "}
              / jour TTC
            </span>
          </p>
          <p className="mt-4 text-sm text-muted-foreground">{summary}</p>
          <p className="mt-2 text-sm font-medium text-foreground">
            Parc :{" "}
            {tool.stock_status === "available"
              ? "disponible"
              : tool.stock_status === "limited"
                ? "stock limité — confirmez les dates"
                : "indisponible sur cette période"}
          </p>
          <div className="mt-6">
            <PaymentSplit totalTtcCents={tool.price_per_day_cents * 3} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <OutilReservePrimaryCta title={tool.title} slug={tool.slug} />
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Demander un devis</Link>
            </Button>
          </div>
          <Button asChild variant="link" className="mt-6 px-0">
            <Link href="/catalogue">← Retour catalogue</Link>
          </Button>
        </div>
      </div>

      <div className="mt-12">
        <ToolAvailabilitySection tool={tool} canBlockDates={canBlockDates} />
      </div>

      {tool.agencies ? (
        <Card className="mt-12">
          <CardHeader>
            <CardTitle>Point de prise en charge</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-base font-semibold">{tool.agencies.nom}</p>
            <p className="text-muted-foreground">{tool.agencies.adresse}</p>
            <p className="text-muted-foreground">
              Rayon d&apos;intervention indicatif ~{tool.agencies.zone_km} km.
            </p>
            <p className="pt-2 text-muted-foreground">
              Les demandes de disponibilité sont en général traitées sous{" "}
              <span className="font-medium text-foreground">24h ouvrées</span>.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-12">
        <Card>
          <CardHeader>
            <CardTitle>Caractéristiques</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Attribut</TableHead>
                  <TableHead>Valeur</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(tool.specs).map(([k, v]) => (
                  <TableRow key={k}>
                    <TableCell className="font-medium">{k}</TableCell>
                    <TableCell>{v}</TableCell>
                  </TableRow>
                ))}
                {Object.keys(tool.specs).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2}>
                      Détails disponibles sur demande.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
