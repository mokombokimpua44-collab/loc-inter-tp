/**
 * Seed déterministe squelette BTP (`btp_skeleton`).
 *
 * Prérequis : `DATABASE_URL`, migrations `btp_skeleton` + `pro_messaging` appliquées.
 * Lancement : `npm run seed:btp-skeleton`
 */
import { Prisma, ProNotificationKind, ProOfferStatus } from "@prisma/client";
import { getPrisma } from "../packages/db/src/client";

function siretFor(index: number): string {
  const n = 10_000_000_000_000n + BigInt(index);
  return n.toString().padStart(14, "0").slice(0, 14);
}

const CATEGORIES = ["nacelle", "mini-pelle", "benne", "compacteur", "chariot"] as const;

async function main() {
  const prisma = getPrisma();

  await prisma.$transaction([
    prisma.proNotification.deleteMany({}),
    prisma.proMessagingMessage.deleteMany({}),
    prisma.commercialOffer.deleteMany({}),
    prisma.proMessagingSafetyAck.deleteMany({}),
    prisma.proMessagingThread.deleteMany({}),
    prisma.skeletonChatMessage.deleteMany({}),
    prisma.skeletonChatConversation.deleteMany({}),
    prisma.rentalEquipment.deleteMany({}),
    prisma.privateSite.deleteMany({}),
    prisma.publicTender.deleteMany({}),
    prisma.dashboardSnapshot.deleteMany({}),
    prisma.btpEnterprise.deleteMany({}),
  ]);

  const tenant = await prisma.tenant.findFirst({ select: { id: true } });
  const tenantId = tenant?.id ?? null;

  await prisma.btpEnterprise.createMany({
    data: Array.from({ length: 100 }, (_, i) => ({
      id: `btp_ent_${i}`,
      siret: siretFor(i),
      legalName: `Entreprise BTP démo ${i + 1}`,
      zones: ["Vendée", "Loire-Atlantique"].slice(0, (i % 2) + 1),
      certifications: [{ label: "Qualibat", niveau: (i % 4) + 1 }],
      tenantId,
    })),
  });

  await prisma.rentalEquipment.createMany({
    data: Array.from({ length: 400 }, (_, j) => {
      const i = j % 100;
      const cat = CATEGORIES[j % CATEGORIES.length]!;
      const day = 85 + (j % 40);
      return {
        id: `btp_eq_${j}`,
        reference: `EQ-${String(j + 1).padStart(5, "0")}`,
        title: `${cat.replace("-", " ")} — parc démo ${(j % 12) + 1}`,
        category: cat,
        agency: `Agence Vendée ${(j % 5) + 1}`,
        priceDay: new Prisma.Decimal(`${day}.00`),
        stockUnits: (j % 4) + 1,
        stockStatus: j % 3 === 0 ? "available" : j % 3 === 1 ? "low" : "rented",
        enterpriseId: `btp_ent_${i}`,
      };
    }),
  });

  await prisma.publicTender.createMany({
    data: Array.from({ length: 20 }, (_, i) => ({
      id: `btp_ao_${i}`,
      title: `Marché public démo — lot ${i + 1}`,
      reference: `AO-2026-${String(i + 1).padStart(3, "0")}`,
      description: "Appel d’offres fictif pour le squelette LOC INTER TP.",
      location: "Pays de la Loire",
      publishedAt: new Date(Date.UTC(2026, 0, 1 + i)),
      closesAt: new Date(Date.UTC(2026, 2, 15 + i)),
      status: i % 5 === 0 ? "clos" : "ouvert",
    })),
  });

  await prisma.privateSite.createMany({
    data: Array.from({ length: 30 }, (_, i) => ({
      id: `btp_site_${i}`,
      title: `Chantier privé démo ${i + 1}`,
      location: `La Roche-sur-Yon — zone ${(i % 6) + 1}`,
      status: i % 7 === 0 ? "pause" : "actif",
      enterpriseId: i % 2 === 0 ? `btp_ent_${i % 100}` : null,
      metadata: { code: `PRIV-${String(i + 1).padStart(4, "0")}` },
    })),
  });

  const snapshots = [
    { slug: "parc-loueur", title: "Parc & disponibilités", workspaceKind: "rental-company" },
    { slug: "chantier-jour", title: "Journal de chantier", workspaceKind: "site-manager" },
    { slug: "entreprise-rh", title: "Ressources & certifications", workspaceKind: "btp-company" },
    { slug: "integrations", title: "Clés API & webhooks", workspaceKind: "developer" },
    { slug: "commercial", title: "Pipeline AO / devis", workspaceKind: "btp-company" },
    { slug: "logistique", title: "Planning livraisons", workspaceKind: "rental-company" },
    { slug: "qhse", title: "Indicateurs QHSE", workspaceKind: "site-manager" },
    { slug: "finance", title: "Encours & facturation", workspaceKind: "btp-company" },
    { slug: "support", title: "Tickets intégrations", workspaceKind: "developer" },
    { slug: "direction", title: "Synthèse activité", workspaceKind: "btp-company" },
  ] as const;

  await prisma.dashboardSnapshot.createMany({
    data: snapshots.map((s, i) => ({
      id: `btp_dash_${i}`,
      slug: s.slug,
      title: s.title,
      workspaceKind: s.workspaceKind,
      payload: {
        reservations: 12 + i,
        tauxOccupation: 0.62 + (i % 10) * 0.02,
        alertes: i % 4,
        links: [
          { label: "Catalogue", href: "/catalogue" },
          { label: "Démo entreprise", href: "/btp-company" },
        ],
      },
    })),
  });

  const convSpecs = [
    {
      id: "sk_conv_1",
      title: "Nacelle 12 m — La Roche-sur-Yon",
      preview: "Bonjour, je cherche une nacelle pour 3 jours…",
    },
    {
      id: "sk_conv_2",
      title: "Mini-pelle + benne",
      preview: "Devis pour fondations, début février.",
    },
    {
      id: "sk_conv_3",
      title: "Urgence compactage",
      preview: "Chantier privé PRIV-0007, besoin demain matin.",
    },
    {
      id: "sk_conv_4",
      title: "Intégration API catalogue",
      preview: "Je teste le stub /api/search côté ERP…",
    },
    {
      id: "sk_conv_5",
      title: "AO-2026-003 — question lot 2",
      preview: "Peut-on proposer une option sans chauffeur ?",
    },
  ];

  for (const c of convSpecs) {
    await prisma.skeletonChatConversation.create({
      data: {
        id: c.id,
        title: c.title,
        channel: "web",
        messages: {
          create: [
            {
              id: `${c.id}_m1`,
              senderRole: "user",
              content: c.preview,
            },
            {
              id: `${c.id}_m2`,
              senderRole: "assistant",
              content:
                "Réponse squelette : merci pour le contexte. Un conseiller LOC INTER TP peut confirmer disponibilité et tarif.",
            },
          ],
        },
      },
    });
  }

  const DEMO_PARTY_LOUEUR = "demo_party_loueur";
  const DEMO_PARTY_BTP = "demo_party_btp";
  const retention = new Date();
  retention.setMonth(retention.getMonth() + 4);

const DEMO_TENANT_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

  await prisma.proMessagingThread.create({
    data: {
      id: "pro_thr_seed_1",
      tenantId: DEMO_TENANT_ID,
      participantAId: DEMO_PARTY_LOUEUR,
      participantBId: DEMO_PARTY_BTP,
      title: "Nacelle articulée — chantier PRIV-0007 (messagerie pro)",
      safetyBannerAckAt: null,
      retentionExpiresAt: retention,
      messages: {
        create: [
          {
            id: "pro_msg_seed_1",
            senderPartyId: DEMO_PARTY_BTP,
            body: "Bonjour, nous avons besoin d’une nacelle 12 m pour une semaine sur notre chantier privé démo.",
            retentionExpiresAt: retention,
          },
          {
            id: "pro_msg_seed_2",
            senderPartyId: DEMO_PARTY_LOUEUR,
            body: "Bonjour, merci pour le détail. Je vous propose une offre structurée ci-contre dès validation de la bannière sécurité.",
            retentionExpiresAt: retention,
          },
        ],
      },
      offers: {
        create: [
          {
            id: "pro_off_seed_1",
            authorPartyId: DEMO_PARTY_LOUEUR,
            status: ProOfferStatus.sent,
            amountTtcCents: 4200 * 100,
            durationDays: 7,
            responseDeadlineAt: new Date(Date.now() + 72 * 3600_000),
            version: 1,
            templateCode: "btp_location_simple",
            retentionExpiresAt: retention,
          },
        ],
      },
      notifications: {
        create: [
          {
            id: "pro_notif_seed_1",
            recipientPartyId: DEMO_PARTY_BTP,
            kind: ProNotificationKind.offer_sent,
            title: "Nouvelle offre commerciale",
            body: "4200,00 € TTC — 7 j.",
            retentionExpiresAt: retention,
            payload: { emailStub: true, offerId: "pro_off_seed_1" },
          },
        ],
      },
    },
  });

  await prisma.proMessagingThread.create({
    data: {
      id: "pro_thr_seed_2",
      tenantId: DEMO_TENANT_ID,
      participantAId: DEMO_PARTY_BTP,
      participantBId: DEMO_PARTY_LOUEUR,
      title: "Lot AO-2026-001 — option sans chauffeur",
      safetyAcks: {
        create: [{ userId: DEMO_PARTY_BTP }, { userId: DEMO_PARTY_LOUEUR }],
      },
      retentionExpiresAt: retention,
      messages: {
        create: [
          {
            id: "pro_msg_seed_3",
            senderPartyId: DEMO_PARTY_BTP,
            body: "Fil déjà validé côté sécurité (démo) — échanges libres.",
            retentionExpiresAt: retention,
          },
        ],
      },
    },
  });

  // eslint-disable-next-line no-console -- script CLI
  console.log(
    "Seed btp_skeleton OK : 100 entreprises, 400 équipements, 20 AO, 30 chantiers privés, 10 snapshots, 5 conversations chat, 2 fils messagerie pro."
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    const prisma = getPrisma();
    await prisma.$disconnect();
  });
