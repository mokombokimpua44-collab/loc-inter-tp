import type { Metadata } from "next";
import { PublicChatPage } from "@/components/chat/public-chat";

export const metadata: Metadata = {
  title: "Assistant LOC INTER TP",
  description:
    "Chat avec l’assistant commercial — mémoire de conversation et contexte client sécurisés.",
  robots: { index: true, follow: true },
};

export default function ChatPage() {
  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-3xl px-4 py-8 sm:py-12">
      <PublicChatPage />
    </div>
  );
}
