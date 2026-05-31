import { resolveProPartyId } from "@/lib/pro-messaging/party";
import { ProMessagingThreadClient } from "@/components/pro-messaging/pro-messaging-thread-client";

export const metadata = {
  title: "Fil messagerie pro | LOC INTER TP",
};

export default async function MessagerieProThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = await params;
  const partyId = await resolveProPartyId();
  return <ProMessagingThreadClient threadId={threadId} initialPartyId={partyId} />;
}
