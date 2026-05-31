import { VAT_RATE, formatEUR, tvaFromTtc } from "@/lib/constants";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type QuotePdfPayload = {
  reference: string;
  title: string;
  clientName: string | null;
  lines: { label: string; qty: number; unitTtcCents: number; totalTtcCents: number }[];
  deliveryTtcCents: number;
  totalTtcCents: number;
  notes?: string;
  issuerName?: string;
  issuedAt: Date;
};

export async function buildQuotePdfBytes(payload: QuotePdfPayload) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const margin = 48;
  let y = 780;

  const draw = (text: string, size = 11, bold = false, color = rgb(0.12, 0.16, 0.22)) => {
    page.drawText(text, {
      x: margin,
      y,
      size,
      font: bold ? fontBold : font,
      color,
    });
    y -= size + 5;
  };

  const issuer = payload.issuerName ?? PUBLIC_BRAND_NAME;
  draw(issuer, 16, true, rgb(0.15, 0.35, 0.85));
  draw("Devis — TVA 20 %", 12, true);
  y -= 6;
  draw(`Réf. ${payload.reference}`);
  draw(`Date : ${payload.issuedAt.toLocaleDateString("fr-FR")}`);
  y -= 8;
  draw("Objet", 12, true);
  draw(payload.title);
  y -= 8;
  draw("Client", 12, true);
  draw(payload.clientName ?? "—");
  y -= 10;
  draw("Lignes", 12, true);
  for (const line of payload.lines) {
    draw(
      `${line.label} — ${line.qty} × ${formatEUR(line.unitTtcCents)} = ${formatEUR(line.totalTtcCents)}`
    );
  }
  if (payload.deliveryTtcCents > 0) {
    draw(`Livraison (indicatif) : ${formatEUR(payload.deliveryTtcCents)}`);
  }
  y -= 6;
  const { htCents, tvaCents } = tvaFromTtc(payload.totalTtcCents);
  draw(`Montant HT : ${formatEUR(htCents)}`);
  draw(`TVA ${Math.round(VAT_RATE * 100)} % : ${formatEUR(tvaCents)}`);
  draw(`Total TTC : ${formatEUR(payload.totalTtcCents)}`, 12, true);
  if (payload.notes) {
    y -= 12;
    draw("Notes", 12, true);
    draw(payload.notes);
  }

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}
