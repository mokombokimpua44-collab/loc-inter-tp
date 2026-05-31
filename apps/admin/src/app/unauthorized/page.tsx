import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-ops-bg)] px-4 text-center">
      <h1 className="text-2xl font-semibold text-white">Accès refusé</h1>
      <p className="mt-3 max-w-md text-sm text-[var(--color-ops-muted)]">
        Ce compte n’est pas autorisé sur la console opérations. Il doit être{" "}
        <strong className="text-gray-300">administrateur global</strong> ou membre du tenant LOC
        INTER TP avec un rôle équipe (owner, admin, staff).
      </p>
      <Link
        href="/login"
        className="mt-6 text-sm text-emerald-400 underline-offset-4 hover:underline"
      >
        Retour connexion
      </Link>
    </div>
  );
}
