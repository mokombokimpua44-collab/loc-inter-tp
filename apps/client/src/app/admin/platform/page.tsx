import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminPlatformHomePage() {
  const links = [
    {
      href: "/admin/platform/registrations",
      title: "Inscriptions & événements auth",
      description: "Qui s’est inscrit, quand, et journaux d’événements (sans secrets).",
    },
    {
      href: "/admin/platform/tenants",
      title: "Tenants",
      description: "Organisations et paramètres catalogue public.",
    },
    {
      href: "/admin/platform/memberships",
      title: "Adhésions & rôles",
      description: "Liaisons utilisateur ↔ tenant ↔ rôle RBAC.",
    },
    {
      href: "/admin",
      title: "Admin outils (catalogue)",
      description: "Retour vers la gestion des fiches matériel.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Console plateforme</h1>
      <p className="mt-2 text-muted-foreground text-sm max-w-2xl">
        Réservé au rôle plateforme <code className="text-xs">profiles.role = admin</code>.
        Les opérations catalogue restent sous <Link href="/admin" className="underline">/admin</Link>.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="group block rounded-xl">
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-lg group-hover:text-primary">{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
