/** Contrats JSON partagés entre routes API squelette et UI (alignés sur Prisma `btp_skeleton`). */

export type BtpEnterpriseCard = {
  id: string;
  siret: string;
  legalName: string;
  zones: unknown;
  certifications: unknown;
};

export type RentalEquipmentCard = {
  id: string;
  reference: string;
  title: string;
  category: string;
  agency: string | null;
  priceDay: string | null;
  stockUnits: number;
  stockStatus: string;
  enterpriseId: string;
};

export type MockChatThreadCard = {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
};

export type SearchResponse = {
  source: "prisma" | "static";
  query: string;
  enterprises: BtpEnterpriseCard[];
  equipment: RentalEquipmentCard[];
};

export type ReserveRequest = {
  equipmentId?: string;
  start?: string;
  end?: string;
  notes?: string;
};

export type ReserveResponse = {
  ok: true;
  reservationId: string;
  status: "mock_confirmée";
  echo: ReserveRequest;
};

export type PaymentsRequest = {
  amountCents?: number;
  currency?: string;
  connectAccountId?: string;
};

export type PaymentsResponse = {
  ok: true;
  mode: "mock_stripe_connect";
  clientSecret: string;
  paymentIntentId: string;
};

export type AgentChatRequest = {
  message?: string;
  threadId?: string;
};

export type AgentChatResponse = {
  ok: true;
  reply: string;
  ragChunks: Array<{ id: string; score: number; text: string }>;
};
