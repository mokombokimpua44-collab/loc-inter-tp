import { NextResponse } from "next/server";
import { tryGetPrisma } from "@locintertp/db";
import type { MockChatThreadCard } from "@/lib/btp/skeleton-contracts";

const fallbackThreads: MockChatThreadCard[] = [
  {
    id: "btp_thread_1",
    title: "Nacelle 12 m — La Roche-sur-Yon",
    preview: "Bonjour, je cherche une nacelle pour 3 jours…",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "btp_thread_2",
    title: "Mini-pelle + benne",
    preview: "Devis pour fondations, début février.",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "btp_thread_3",
    title: "Urgence compactage",
    preview: "Chantier privé, besoin demain matin.",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "btp_thread_4",
    title: "Intégration API catalogue",
    preview: "Je teste le stub /api/search côté ERP…",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "btp_thread_5",
    title: "AO — question lot 2",
    preview: "Peut-on proposer une option sans chauffeur ?",
    updatedAt: new Date().toISOString(),
  },
];

export async function GET() {
  const prisma = tryGetPrisma();
  if (!prisma) {
    return NextResponse.json({ source: "static", threads: fallbackThreads });
  }

  const rows = await prisma.skeletonChatConversation.findMany({
    orderBy: { updatedAt: "desc" },
    take: 8,
    select: {
      id: true,
      title: true,
      updatedAt: true,
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { content: true },
      },
    },
  });

  if (rows.length === 0) {
    return NextResponse.json({ source: "static", threads: fallbackThreads });
  }

  const threads: MockChatThreadCard[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    preview: r.messages[0]?.content ?? "—",
    updatedAt: r.updatedAt.toISOString(),
  }));

  return NextResponse.json({ source: "prisma", threads });
}
