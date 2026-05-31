import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function DeveloperDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Intégrations & API</h1>
        <p className="max-w-2xl text-muted-foreground">
          Espace squelette pour clés API fictives, webhooks et tests des routes mock (
          <code className="text-xs">/api/search</code>, <code className="text-xs">/api/agent/chat</code>
          , etc.).
        </p>
      </header>
      <div className="rounded-xl border bg-muted/30 p-4 font-mono text-xs leading-relaxed text-foreground">
        curl -s &quot;http://localhost:3000/api/search?q=nacelle&amp;limit=3&quot;
      </div>
      <p className="text-xs text-muted-foreground">
        Adaptez l’hôte (localhost, preview Vercel, etc.) selon votre environnement.
      </p>
      <Button asChild variant="secondary">
        <Link href="/admin">Console admin existante</Link>
      </Button>
    </div>
  );
}
