/**
 * Seed déterministe pour le squelette BTP (`btp_skeleton`) :
 * 100 entreprises, 400 équipements, 20 AO publics, 30 chantiers privés,
 * 10 snapshots dashboard, 5 conversations chat avec messages.
 *
 * Requiert DATABASE_URL et migration `20260513141000_btp_skeleton_domain` appliquée.
 */
import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  "Nacelle",
  "Mini-pelle",
  "Chargeuse",
  "Compacteur",
  "Camion-grue",
  "Échafaudage",
] as const;

const WORKSPACE_KINDS = [
  "btp_company",
  "site_manager",
  "rental_company",
  "developer",
] as const;

async function clearSkeleton() {
  await prisma.$transaction([
    prisma.proNotification.deleteMany(),
    prisma.commercialOffer.deleteMany(),
    prisma.proMessagingMessage.deleteMany(),
    prisma.proMessagingSafetyAck.deleteMany(),
    prisma.proMessagingThread.deleteMany(),
    prisma.skeletonChatMessage.deleteMany(),
    prisma.skeletonChatConversation.deleteMany(),
    prisma.dashboardSnapshot.deleteMany(),
    prisma.rentalEquipment.deleteMany(),
    prisma.privateSite.deleteMany(),
    prisma.publicTender.deleteMany(),
    prisma.btpEnterprise.deleteMany(),
  ]);
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL manquant pour seed:btp-skeleton");
  }

  await clearSkeleton();

  const now = new Date();

  const enterprises = Array.from({ length: 100 }, (_, i) => ({
    id: `btp_ent_${i}`,
    siret: String(10_000_000_000_000 + i),
    legalName: `Entreprise BTP démo ${i + 1}`,
    zones: ["Vendée", "Loire-Atlantique"].slice(0, 1 + (i % 2)) as unknown as Prisma.InputJsonValue,
    certifications: [
      { code: "Qualibat", niveau: String((i % 3) + 1) },
    ] as unknown as Prisma.InputJsonValue,
    tenantId: null as string | null,
  }));

  await prisma.btpEnterprise.createMany({ data: enterprises });

  const equipment = Array.from({ length: 400 }, (_, i) => {
    const cat = CATEGORIES[i % CATEGORIES.length];
    return {
      id: `btp_eq_${i}`,
      reference: `EQ-${String(i).padStart(5, "0")}`,
      title: `${cat} loc #${i + 1}`,
      category: cat,
      agency: i % 4 === 0 ? null : `Agence ${(i % 6) + 1}`,
      priceDay: new Prisma.Decimal((95 + (i % 55)).toFixed(2)),
      stockUnits: (i % 9) + 1,
      stockStatus: ["available", "rented", "maintenance"][i % 3],
      enterpriseId: `btp_ent_${i % 100}`,
    };
  });

  await prisma.rentalEquipment.createMany({ data: equipment });

  const tenders = Array.from({ length: 20 }, (_, i) => ({
    id: `btp_ao_${i}`,
    title: `Appel d’offres public démo ${i + 1}`,
    reference: `AO-2026-${String(i).padStart(4, "0")}`,
    description: "Marché public fictif (données squelette Prisma).",
    location: ["La Roche-sur-Yon", "Nantes", "Les Sables-d'Olonne"][i % 3],
    status: i % 6 === 0 ? "closed" : "open",
    publishedAt: new Date(Date.UTC(2026, 0, 3 + i)),
    closesAt: new Date(Date.UTC(2026, 2, 10 + i)),
  }));

  await prisma.publicTender.createMany({ data: tenders });

  const sites = Array.from({ length: 30 }, (_, i) => ({
    id: `btp_site_${i}`,
    title: `Chantier privé démo ${i + 1}`,
    location: ["Challans", "Fontenay-le-Comte", "Luçon"][i % 3],
    status: i % 7 === 0 ? "paused" : "active",
    enterpriseId: `btp_ent_${i % 100}`,
    metadata: { phase: ["préparation", "gros-œuvre", "finitions"][i % 3] } as Prisma.InputJsonValue,
  }));

  await prisma.privateSite.createMany({ data: sites });

  const dashboards = Array.from({ length: 10 }, (_, i) => ({
    id: `btp_dash_${i}`,
    slug: `workspace-dashboard-${i + 1}`,
    title: `Tableau de bord ${i + 1}`,
    workspaceKind: WORKSPACE_KINDS[i % WORKSPACE_KINDS.length],
    payload: {
      kpiCards: i + 3,
      mockRevenueEur: 12000 * (i + 1),
      refreshedAt: now.toISOString(),
    } as Prisma.InputJsonValue,
  }));

  await prisma.dashboardSnapshot.createMany({ data: dashboards });

  for (let i = 0; i < 5; i += 1) {
    await prisma.skeletonChatConversation.create({
      data: {
        id: `btp_chat_${i}`,
        title: `Conversation assistant ${i + 1}`,
        channel: "web",
        messages: {
          create: [
            {
              id: `btp_chat_${i}_u`,
              senderRole: "user",
              content: `Bonjour, je cherche un ${CATEGORIES[i % CATEGORIES.length]} pour la semaine prochaine.`,
            },
            {
              id: `btp_chat_${i}_a`,
              senderRole: "assistant",
              content:
                "Voici trois options disponibles près de votre zone (réponse mock squelette). Je peux affiner sur budget et délai.",
            },
          ],
        },
      },
    });
  }

  // eslint-disable-next-line no-console -- script CLI
  console.log(
    "seed:btp-skeleton OK — 100 entreprises, 400 équipements, 20 AO, 30 chantiers privés, 10 dashboards, 5 chats.",
  );
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console -- script CLI
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
