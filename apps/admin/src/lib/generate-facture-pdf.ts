import jsPDF from "jspdf";

type JsPdfDoc = InstanceType<typeof jsPDF>;

/** Données alignées sur `FactureRow` (console factures) + métadonnées optionnelles. */
export type FacturePdfInput = {
  reference: string;
  status: string;
  amount_ttc_cents: number | null;
  due_date: string | null;
  created_at: string;
  metadata?: Record<string, unknown> | null;
  business_clients?: {
    name: string;
    company_name: string | null;
    email: string | null;
  } | null;
};

const STATUS_LABEL_PDF: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  paid: "Payée",
  overdue: "En retard",
  cancelled: "Annulée",
};

const DOC_TYPE_LABEL: Record<string, string> = {
  facture: "FACTURE",
  devis: "DEVIS",
  avoir: "AVOIR",
};

type PdfLigne = {
  description: string;
  quantite: number;
  prix_unitaire_ht: number;
  taux_tva: number;
  total_ht: number;
};

function metaStr(meta: Record<string, unknown> | null | undefined, key: string): string | undefined {
  const v = meta?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function clientNom(row: FacturePdfInput): string {
  const nom = metaStr(row.metadata ?? undefined, "client_nom");
  if (nom) return nom;
  const bc = row.business_clients;
  if (!bc) return "—";
  return (bc.company_name?.trim() || bc.name?.trim() || "—") as string;
}

function docTypeKey(row: FacturePdfInput): keyof typeof DOC_TYPE_LABEL {
  const t = metaStr(row.metadata ?? undefined, "doc_type")?.toLowerCase();
  if (t === "devis" || t === "avoir" || t === "facture") return t;
  return "facture";
}

function num(v: unknown): number | undefined {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (typeof v === "string") {
    const n = parseFloat(v.replace(/\s/g, "").replace(",", "."));
    if (!Number.isNaN(n)) return n;
  }
  return undefined;
}

function parseLignes(meta: Record<string, unknown> | null | undefined): PdfLigne[] {
  const raw = meta?.lignes;
  if (!Array.isArray(raw) || raw.length === 0) return [];

  const out: PdfLigne[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const description =
      typeof o.description === "string"
        ? o.description
        : typeof o.libelle === "string"
          ? o.libelle
          : "";
    const quantite = num(o.quantite ?? o.qty ?? o.quantity) ?? 1;
    const prix_unitaire_ht =
      num(o.prix_unitaire_ht ?? o.pu_ht ?? o.prix_ht) ?? 0;
    const taux_tva = num(o.taux_tva ?? o.tva) ?? 20;
    const total_ht =
      num(o.total_ht ?? o.montant_ht) ??
      Math.round(quantite * prix_unitaire_ht * 100) / 100;

    out.push({
      description: description || "—",
      quantite,
      prix_unitaire_ht,
      taux_tva,
      total_ht,
    });
  }
  return out;
}

function formatDateFr(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function deriveTotals(
  row: FacturePdfInput,
  lignes: PdfLigne[],
  meta: Record<string, unknown> | null | undefined
): { lignes: PdfLigne[]; total_ht: number; total_tva: number; total_ttc: number } {
  const ttcEuro = (row.amount_ttc_cents ?? 0) / 100;

  const htMeta = num(meta?.total_ht);
  const tvaMeta = num(meta?.total_tva);
  const ttcMeta = num(meta?.total_ttc);

  if (lignes.length > 0) {
    const sumHt = lignes.reduce((s, l) => s + l.total_ht, 0);
    let total_ht = htMeta ?? sumHt;
    let total_tva = tvaMeta;
    const total_ttc = ttcMeta ?? ttcEuro;
    if (total_tva === undefined) {
      total_tva = Math.round((total_ttc - total_ht) * 100) / 100;
    }
    if (htMeta === undefined && tvaMeta !== undefined) {
      total_ht = Math.round((total_ttc - tvaMeta) * 100) / 100;
    }
    return { lignes, total_ht, total_tva: total_tva ?? 0, total_ttc };
  }

  const defaultTtc = ttcMeta ?? ttcEuro;
  const rate = 0.2;
  const ht = Math.round((defaultTtc / (1 + rate)) * 100) / 100;
  const tva = Math.round((defaultTtc - ht) * 100) / 100;
  const label =
    metaStr(meta ?? undefined, "ligne_defaut") ?? "Prestations (détail non renseigné en base)";

  return {
    lignes: [
      {
        description: label,
        quantite: 1,
        prix_unitaire_ht: ht,
        taux_tva: 20,
        total_ht: ht,
      },
    ],
    total_ht: htMeta ?? ht,
    total_tva: tvaMeta ?? tva,
    total_ttc: defaultTtc,
  };
}

const W = 210;
const GOLD: [number, number, number] = [212, 168, 67];
const DARK: [number, number, number] = [30, 34, 45];
const GREY: [number, number, number] = [100, 110, 130];
const LIGHT: [number, number, number] = [245, 246, 248];

function drawTableHeader(doc: jsPDF, tableY: number) {
  doc.setFillColor(DARK[0], DARK[1], DARK[2]);
  doc.rect(0, tableY, W, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("DESCRIPTION", 15, tableY + 6);
  doc.text("QTÉ", 115, tableY + 6, { align: "right" });
  doc.text("P.U. HT", 145, tableY + 6, { align: "right" });
  doc.text("TVA", 165, tableY + 6, { align: "right" });
  doc.text("TOTAL HT", W - 15, tableY + 6, { align: "right" });
}

/**
 * Génère et télécharge un PDF facture / devis / avoir (marque LOC INTER TP).
 * Les lignes et totaux détaillés sont lus dans `metadata` (`lignes`, `total_ht`, etc.) ;
 * sinon un récapitulatif unique est dérivé du montant TTC.
 */
export function generateFacturePdf(facture: FacturePdfInput): void {
  const doc: JsPdfDoc = new jsPDF({ unit: "mm", format: "a4" });
  const meta = facture.metadata ?? undefined;

  doc.setFillColor(DARK[0], DARK[1], DARK[2]);
  doc.rect(0, 0, W, 45, "F");

  doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.rect(0, 45, W, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("LOC INTER TP", 15, 22);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
  const typeLabel = DOC_TYPE_LABEL[docTypeKey(facture)] ?? "FACTURE";
  doc.text(typeLabel, 15, 33);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(facture.reference || "—", W - 15, 22, { align: "right" });
  doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setFontSize(9);
  const statutFr = STATUS_LABEL_PDF[facture.status] ?? facture.status;
  doc.text(statutFr.toUpperCase(), W - 15, 31, { align: "right" });

  doc.setTextColor(GREY[0], GREY[1], GREY[2]);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("FACTURÉ À", 15, 58);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(DARK[0], DARK[1], DARK[2]);
  doc.setFontSize(10);
  doc.text(clientNom(facture), 15, 65);

  doc.setTextColor(GREY[0], GREY[1], GREY[2]);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("DATE D'ÉMISSION", W - 80, 58);
  doc.text("DATE D'ÉCHÉANCE", W - 80, 70);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(DARK[0], DARK[1], DARK[2]);
  doc.setFontSize(10);
  doc.text(formatDateFr(facture.created_at), W - 15, 58, { align: "right" });
  doc.text(formatDateFr(facture.due_date), W - 15, 70, { align: "right" });

  const parsed = parseLignes(meta ?? null);
  const { lignes, total_ht, total_tva, total_ttc } = deriveTotals(
    facture,
    parsed,
    meta ?? null
  );

  let tableY = 88;
  drawTableHeader(doc, tableY);
  let y = tableY + 9;

  const ROW_H = 9;
  const PAGE_BOTTOM = 265;

  lignes.forEach((ligne, i) => {
    if (y + ROW_H > PAGE_BOTTOM) {
      doc.addPage();
      tableY = 20;
      drawTableHeader(doc, tableY);
      y = tableY + 9;
    }
    if (i % 2 === 1) {
      doc.setFillColor(LIGHT[0], LIGHT[1], LIGHT[2]);
      doc.rect(0, y, W, ROW_H, "F");
    }
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const desc = ligne.description || "";
    doc.text(desc.length > 55 ? `${desc.slice(0, 52)}…` : desc, 15, y + 6);
    doc.text(String(ligne.quantite), 115, y + 6, { align: "right" });
    doc.text(`${ligne.prix_unitaire_ht.toLocaleString("fr-FR")} €`, 145, y + 6, {
      align: "right",
    });
    doc.text(`${ligne.taux_tva}%`, 165, y + 6, { align: "right" });
    doc.text(`${ligne.total_ht.toLocaleString("fr-FR")} €`, W - 15, y + 6, {
      align: "right",
    });
    y += ROW_H;
  });

  if (y + 28 > PAGE_BOTTOM) {
    doc.addPage();
    y = 30;
  }

  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.5);
  doc.line(0, y + 4, W, y + 4);

  y += 12;
  const totalsX = 130;
  doc.setTextColor(GREY[0], GREY[1], GREY[2]);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Total HT", totalsX, y);
  doc.setTextColor(DARK[0], DARK[1], DARK[2]);
  doc.text(`${total_ht.toLocaleString("fr-FR")} €`, W - 15, y, { align: "right" });

  y += 8;
  doc.setTextColor(GREY[0], GREY[1], GREY[2]);
  doc.text("TVA", totalsX, y);
  doc.setTextColor(DARK[0], DARK[1], DARK[2]);
  doc.text(`${total_tva.toLocaleString("fr-FR")} €`, W - 15, y, { align: "right" });

  y += 6;
  doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.rect(totalsX - 5, y, W - totalsX + 5, 11, "F");
  doc.setTextColor(30, 34, 45);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL TTC", totalsX, y + 7.5);
  doc.text(`${total_ttc.toLocaleString("fr-FR")} €`, W - 15, y + 7.5, { align: "right" });

  const notes = metaStr(meta ?? undefined, "notes");
  if (notes) {
    y += 22;
    if (y + 40 > PAGE_BOTTOM) {
      doc.addPage();
      y = 25;
    }
    doc.setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("NOTES", 15, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.setFontSize(9);
    const noteLines = doc.splitTextToSize(notes, 180);
    doc.text(noteLines, 15, y + 6);
  }

  doc.setFillColor(DARK[0], DARK[1], DARK[2]);
  doc.rect(0, 282, W, 15, "F");
  doc.setTextColor(GREY[0], GREY[1], GREY[2]);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Document généré par LOC INTER TP", W / 2, 291, { align: "center" });

  const safeName = (facture.reference || "facture").replace(/[^\w.-]+/g, "_");
  doc.save(`${safeName}.pdf`);
}
