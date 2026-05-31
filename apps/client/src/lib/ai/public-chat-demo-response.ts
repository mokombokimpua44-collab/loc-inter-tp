import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  extractCity,
  extractContactPref,
  extractDates,
  extractEquipment,
} from "@/lib/chat/qualification-heuristics";

function buildDemoAssistantReply(message: string): string {
  const msg = message.trim();
  const eq = extractEquipment(msg);
  const city = extractCity(msg);
  const dates = extractDates(msg);
  const contact = extractContactPref(msg);

  const bits: string[] = [];
  if (eq) bits.push(`**${eq}**`);
  if (city) bits.push(city);
  if (dates) bits.push(dates);
  if (contact === "phone") bits.push("rappel par téléphone");
  else if (contact === "email") bits.push("réponse par email");
  else if (contact === "either") bits.push("contact au choix");

  const intro =
    bits.length > 0
      ? `Merci — j’ai bien noté : ${bits.join(" · ")}. `
      : "Merci pour votre message. ";

  return (
    intro +
    "Je ne peux pas confirmer les disponibilités ni finaliser une réservation depuis cette session (accès catalogue non branché). " +
    "Pour avancer tout de suite : ouvrez le [catalogue](/catalogue) pour choisir un matériel et demander une dispo, " +
    "ou passez par la page [Contact](/contact) pour qu’un conseiller vous rappelle."
  );
}

/** Réponse JSON stable pour smoke tests / dev sans DB tenant (aucune persistance). */
export function publicChatDemoJson(input: {
  conversationId?: string;
  message: string;
}) {
  const conversationId =
    input.conversationId && input.conversationId.length > 0
      ? input.conversationId
      : randomUUID();
  return {
    success: true as const,
    traceId: randomUUID(),
    conversationId,
    clientId: null as string | null,
    reply: buildDemoAssistantReply(input.message),
    memory: {
      read: { session: 0, summaries: 0, longTerm: 0, policy: 0 },
      sessionWritten: false,
    },
    summarization: { triggered: false as const },
    demo: true as const,
  };
}

export function publicChatDemoResponse(input: {
  conversationId?: string;
  message: string;
}) {
  return NextResponse.json(publicChatDemoJson(input), { status: 200 });
}

export function allowPublicChatDemo(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.PUBLIC_CHAT_DEMO === "1"
  );
}
