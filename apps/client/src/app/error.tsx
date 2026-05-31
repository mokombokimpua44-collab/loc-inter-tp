"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-4 py-12 text-center">
      <div className="flex max-w-lg flex-col gap-4">
        <h1 className="text-foreground text-3xl font-semibold tracking-tight">
          Une erreur s’est produite
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          {error.message ||
            "Réessayez dans un instant ou revenez à l’accueil."}
        </p>
      </div>
      <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <Button type="button" className="w-full sm:w-auto" onClick={() => reset()}>
          Réessayer
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <Link href="/">Accueil</Link>
        </Button>
      </div>
    </div>
  );
}
