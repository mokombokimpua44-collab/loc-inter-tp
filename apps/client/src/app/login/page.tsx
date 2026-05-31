import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <AuthCard mode="login" nextPath={sp.next ?? "/dashboard/client"} />
      <p className="text-center text-sm text-muted-foreground mt-6">
        Pas encore d’accès ?{" "}
        <Button variant="link" asChild className="px-1">
          <Link href="/register">Demander un accès</Link>
        </Button>
      </p>
    </div>
  );
}
