import { readFile } from "node:fs/promises";
import path from "node:path";
import { VAT_RATE, formatEUR, tvaFromTtc } from "@/lib/constants";
import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import sharp from "sharp";

export type InvoicePayload = {
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  toolTitle: string;
  periodLabel: string;
  amountTtcCents: number;
  issuedAt: Date;
  /** Émetteur facture (tenant white-label) */
  issuerName?: string;
};

export async function buildInvoicePdfBytes(payload: InvoicePayload) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const { htCents, tvaCents } = tvaFromTtc(payload.amountTtcCents);
  const margin = 48;
  let y = 780;

  const draw = (
    text: string,
    size = 11,
    bold = false,
    color = rgb(0.12, 0.16, 0.22)
  ) => {
    page.drawText(text, {
      x: margin,
      y,
      size,
      font: bold ? fontBold : font,
      color,
    });
    y -= size + 6;
  };

  try {
    const logoPath = path.join(process.cwd(), "public", "images", "logo.svg");
    const svgBuf = await readFile(logoPath);
    const pngBuf = await sharp(svgBuf).resize({ width: 140 }).png().toBuffer();
    const logoImg = await pdf.embedPng(pngBuf);
    const targetW = 72;
    const scale = logoImg.scale(targetW / logoImg.width);
    page.drawImage(logoImg, {
      x: margin,
      y: y - scale.height,
      width: scale.width,
      height: scale.height,
    });
    y -= scale.height + 14;
  } catch {
    /* logo optionnel */
  }

  const issuer = payload.issuerName ?? PUBLIC_BRAND_NAME;
  draw(issuer, 18, true, rgb(0.11, 0.31, 0.54));
  draw("Facture — TVA 20 %", 12, true);
  y -= 8;
  draw(`N° ${payload.invoiceNumber}`);
  draw(`Date : ${payload.issuedAt.toLocaleDateString("fr-FR")}`);
  y -= 12;
  draw("Client", 12, true);
  draw(payload.clientName);
  draw(payload.clientEmail);
  y -= 12;
  draw("Prestation", 12, true);
  draw(`${payload.toolTitle} — ${payload.periodLabel}`);
  y -= 12;
  draw(`Montant HT : ${formatEUR(htCents)}`);
  draw(`TVA ${Math.round(VAT_RATE * 100)} % : ${formatEUR(tvaCents)}`);
  draw(`Montant TTC : ${formatEUR(payload.amountTtcCents)}`, 12, true, rgb(0.12, 0.16, 0.22));

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}
