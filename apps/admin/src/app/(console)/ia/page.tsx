import { IaConsole } from "@/components/ia-console";
import { OpsChatPanel } from "./ops-chat";

export const dynamic = "force-dynamic";

export default function IaPage() {
  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-lg font-medium text-white">Console IA opérations</h2>
        <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
          Mémoire, actions sensibles, validations et audit — même tenant que le site public, accès
          restreint équipe.
        </p>
      </div>

      <IaConsole />

      <div className="border-t border-[var(--color-ops-border)] pt-8">
        <h3 className="text-sm font-semibold text-white">Assistant conversationnel interne</h3>
        <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
          Posez vos questions opérationnelles (les réponses utilisent l’API interne avec garde-fous).
        </p>
        <div className="mt-4">
          <OpsChatPanel />
        </div>
      </div>
    </div>
  );
}
