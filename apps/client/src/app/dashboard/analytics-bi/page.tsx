import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardLayout } from "@/components/dashboard-layout";

export default function AnalyticsBiPage() {
  return (
    <DashboardLayout active="/dashboard/analytics-bi">
      <div className="max-w-6xl space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Intelligence commerciale</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Indicateurs pour ajuster prix, stocks et actions commerciales — alimentation par
            vos données de réservation et paiements (évolution prévue : exports Stripe +
            entrepôt décisionnel).
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Tendance CA</CardTitle>
              <CardDescription>30 derniers jours (à connecter)</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">—</p>
              <p className="text-xs text-muted-foreground mt-2">
                Comparer aux mois précédents pour détecter les creux.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Panier moyen</CardTitle>
              <CardDescription>Réservations payées</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">—</p>
              <p className="text-xs text-muted-foreground mt-2">
                Objectif : suivre marge et options vendues.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Taux de conversion</CardTitle>
              <CardDescription>Devis → paiement</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-primary">—</p>
              <p className="text-xs text-muted-foreground mt-2">
                Relancer les devis expirés ou refusés.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Top matériels</CardTitle>
              <CardDescription>Rotation la plus forte</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                À alimenter par requêtes agrégées sur <code className="text-xs">reservations</code>{" "}
                + <code className="text-xs">tools</code>.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Lignes faibles</CardTitle>
              <CardDescription>Peu réservées</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Suggestions : baisser prix test, pack promo, ou mise en avant catalogue.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Devis refusés</CardTitle>
              <CardDescription>Analyse des causes</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Relier aux motifs dans les métadonnées devis / appels.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
