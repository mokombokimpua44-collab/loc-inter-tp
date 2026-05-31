import type { Metadata } from "next";
import { ContextualPanel } from "./contextual-panel";

export const metadata: Metadata = {
  title: "Assistant contextuel | LOCINTER.TP",
  description:
    "Panneau d’aide avec contexte de page (URL, titre, extrait) — même moteur IA que le site, garde-fous serveur.",
};

export default function AssistantContextuelPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Assistant contextuel
      </h1>
      <p className="mt-3 text-muted-foreground">
        Utilisez ce panneau depuis un onglet du navigateur : collez l’URL, le titre et un extrait
        de la page (par exemple une sélection depuis Google ou un site partenaire), puis posez
        votre question. Pour une intégration « pendant la navigation » sans copier-coller, une
        extension navigateur peut ouvrir cette page en pop-up et transmettre l’URL via les
        paramètres de requête — voir la documentation de déploiement.
      </p>
      <div className="mt-8">
        <ContextualPanel />
      </div>
    </div>
  );
}
