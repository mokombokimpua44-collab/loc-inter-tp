import Link from "next/link";
import {
  PRO_MESSAGING_SAFETY_BODY,
  PRO_MESSAGING_SAFETY_TITLE,
} from "@/lib/pro-messaging/constants";

export default function SecuriteMessagerieProPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 prose prose-neutral dark:prose-invert">
      <p className="text-sm text-muted-foreground not-prose">
        <Link href="/dashboard/pro/messagerie" className="underline">
          Retour à la messagerie pro
        </Link>
      </p>
      <h1 className="text-2xl font-semibold tracking-tight mt-4">
        {PRO_MESSAGING_SAFETY_TITLE}
      </h1>
      <p className="lead text-muted-foreground">{PRO_MESSAGING_SAFETY_BODY}</p>
      <h2 className="text-lg font-medium mt-8">Conservation des échanges</h2>
      <p>
        Le canal de négociation structurée (messages, offres et PDF générés) est
        soumis à une durée de conservation limitée (indicatif : quatre mois,
        prolongée à chaque activité sur le fil), sauf obligations légales
        contraires. Les textes définitifs figurent dans la politique de
        confidentialité validée par votre organisation.
      </p>
      <h2 className="text-lg font-medium mt-8">Signalement</h2>
      <p>
        Si une tentative de détournement hors plateforme vous semble suspecte,
        conservez les preuves dans l’interface et contactez votre référent
        conformément au process interne LOC INTER TP.
      </p>
    </div>
  );
}
