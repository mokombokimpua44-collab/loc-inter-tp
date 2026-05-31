import { resolveProPartyId } from "@/lib/pro-messaging/party";
import { ProMessagingInboxClient } from "@/components/pro-messaging/pro-messaging-inbox-client";

export const metadata = {
  title: "Messagerie pro | LOC INTER TP",
};

export default async function MessagerieProPage() {
  const partyId = await resolveProPartyId();
  return <ProMessagingInboxClient initialPartyId={partyId} />;
}
