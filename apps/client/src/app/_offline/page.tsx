import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Hors ligne</h1>
      <p className="text-muted-foreground mt-2">
        Vérifiez votre connexion, puis réessayez.
      </p>
      <Link href="/" className="mt-6 inline-block text-primary underline">
        Retour à l’accueil
      </Link>
    </div>
  );
}
