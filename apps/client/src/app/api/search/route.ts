import { NextResponse } from "next/server";
import { Prisma, tryGetPrisma } from "@locintertp/db";
import type { SearchResponse } from "@/lib/btp/skeleton-contracts";

const insensitive = Prisma.QueryMode.insensitive;

const staticEnterprises: SearchResponse["enterprises"] = [
  {
    id: "static-ent-1",
    siret: "00000000000001",
    legalName: "Entreprise exemple (hors base)",
    zones: ["Vendée"],
    certifications: [],
  },
];

const staticEquipment: SearchResponse["equipment"] = [
  {
    id: "static-eq-1",
    reference: "EQ-DEMO-1",
    title: "Nacelle articulée — exemple statique",
    category: "nacelle",
    agency: "Agence démo",
    priceDay: "120.00",
    stockUnits: 2,
    stockStatus: "disponible",
    enterpriseId: "static-ent-1",
  },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const limit = Math.min(Number(searchParams.get("limit") ?? "8") || 8, 24);

  const prisma = tryGetPrisma();
  if (!prisma) {
    const body: SearchResponse = {
      source: "static",
      query: q,
      enterprises: q ? staticEnterprises : [],
      equipment: q ? staticEquipment : [],
    };
    return NextResponse.json(body);
  }

  if (q.length === 0) {
    const body: SearchResponse = { source: "prisma", query: q, enterprises: [], equipment: [] };
    return NextResponse.json(body);
  }

  const whereEnt: Prisma.BtpEnterpriseWhereInput = {
    OR: [
      { legalName: { contains: q, mode: insensitive } },
      { siret: { contains: q.replace(/\s/g, ""), mode: insensitive } },
    ],
  };

  const whereEq: Prisma.RentalEquipmentWhereInput = {
    OR: [
      { title: { contains: q, mode: insensitive } },
      { reference: { contains: q, mode: insensitive } },
      { category: { contains: q, mode: insensitive } },
    ],
  };

  const [enterprises, equipment] = await Promise.all([
    prisma.btpEnterprise.findMany({
      where: whereEnt,
      take: limit,
      orderBy: { legalName: "asc" },
      select: {
        id: true,
        siret: true,
        legalName: true,
        zones: true,
        certifications: true,
      },
    }),
    prisma.rentalEquipment.findMany({
      where: whereEq,
      take: limit,
      orderBy: { title: "asc" },
      select: {
        id: true,
        reference: true,
        title: true,
        category: true,
        agency: true,
        priceDay: true,
        stockUnits: true,
        stockStatus: true,
        enterpriseId: true,
      },
    }),
  ]);

  const body: SearchResponse = {
    source: "prisma",
    query: q,
    enterprises,
    equipment: equipment.map((e) => ({
      ...e,
      priceDay: e.priceDay?.toString() ?? null,
    })),
  };
  return NextResponse.json(body);
}
