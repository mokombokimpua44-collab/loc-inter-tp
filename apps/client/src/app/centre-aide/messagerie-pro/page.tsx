import Link from "next/link";

export const metadata = {
  title: "Messagerie pro — sécurité & conservation | LOC INTER TP",
  description:
    "Recommandations anti-arnaque et durée de conservation des échanges professionnels sur LOC INTER TP.",
};

export default function CentreAideMessagerieProPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 space-y-8 text-sm leading-relaxed">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Centre d’aide</p>
        <h1 className="text-3xl font-bold tracking-tight mt-2">Messagerie professionnelle</h1>
        <p className="text-muted-foreground mt-2">
          Sécurité des échanges B2B et traitement des données du canal « offres & messages pro ».
        </p>
      </div>

      <section className="space-y-3 rounded-2xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Paiements et facturation hors plateforme</h2>
        <p>
          Si un interlocuteur vous invite à payer, facturer ou conclure définitivement en dehors de LOC INTER TP, nous
          vous recommandons de <strong>refuser</strong>. Vous perdez alors la traçabilité de la plateforme (historique,
          offres versionnées, devis officiel). Ce dispositif vise à réduire les ambiguïtés et les arnaques fréquentes
          sur les marketplaces ; il ne remplace pas les conseils juridiques ou contractuels adaptés à votre situation.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-6">
        <h2 className="text-lg font-semibold">Conservation des données (RGPD)</h2>
        <p>
          Pour le canal messagerie professionnelle (messages, métadonnées d’offres structurées et références aux PDF de
          devis générés dans ce cadre), la durée de rétention appliquée par défaut est de{" "}
          <strong>quatre (4) mois</strong> à compter de la dernière activité sur le fil concerné, sauf obligation légale
          contraire (ex. conservation comptable plus longue lorsque la transaction est finalisée — à confirmer avec vos
          conseils). Passé ce délai, les contenus sont supprimés ou anonymisés par un job de purge planifié côté
          infrastructure.
        </p>
        <p className="text-muted-foreground">
          Script opéré par l’équipe technique : à la racine du dépôt,{" "}
          <code className="rounded bg-muted px-1 text-xs">npm run purge:pro-messaging</code> (nécessite{" "}
          <code className="rounded bg-muted px-1 text-xs">DATABASE_URL</code>).
        </p>
      </section>

      <p>
        <Link href="/messagerie-pro" className="text-primary font-medium underline-offset-4 hover:underline">
          Retour à la messagerie pro
        </Link>
        {" · "}
        <Link href="/aide/securite-messagerie-pro" className="text-primary font-medium underline-offset-4 hover:underline">
          Rappel sécurité (version courte)
        </Link>
      </p>
    </div>
  );
}
