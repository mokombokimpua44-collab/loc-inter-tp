import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { LOC_INTER_TP_TENANT_ID } from "@locintertp/shared";
import { createClient } from "@/lib/supabase/server";
import { canAccessOps } from "@/lib/ops-access";

export const dynamic = "force-dynamic";

function monthRangeUtc(year: number, month: number) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { start: start.toISOString(), end: end.toISOString() };
}

function monthDateBoundsLocal(year: number, month: number) {
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastD = new Date(year, month, 0).getDate();
  const last = `${year}-${String(month).padStart(2, "0")}-${String(lastD).padStart(2, "0")}`;
  return { first, last };
}

export async function GET(req: Request) {
  const supabase = await createClient();
  const allowed = await canAccessOps(supabase);
  if (!allowed) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const url = new URL(req.url);
  const year = Number(url.searchParams.get("year"));
  const month = Number(url.searchParams.get("month"));
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: "Paramètres year et month invalides" }, { status: 400 });
  }

  const { start, end } = monthRangeUtc(year, month);
  const { first: expenseFrom, last: expenseTo } = monthDateBoundsLocal(year, month);

  const [invRes, expRes] = await Promise.all([
    supabase
      .from("ops_invoices")
      .select(
        "reference, status, amount_ttc_cents, due_date, created_at, updated_at"
      )
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("created_at", start)
      .lte("created_at", end)
      .order("created_at", { ascending: false }),
    supabase
      .from("ops_expenses")
      .select("label, status, amount_ttc_cents, expense_date, category, created_at")
      .eq("tenant_id", LOC_INTER_TP_TENANT_ID)
      .gte("expense_date", expenseFrom)
      .lte("expense_date", expenseTo)
      .order("expense_date", { ascending: false }),
  ]);

  const invoices = invRes.data ?? [];
  const expenses = expRes.error ? [] : (expRes.data ?? []);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LOC INTER TP";
  workbook.created = new Date();

  const wsInv = workbook.addWorksheet("Factures", {
    properties: { tabColor: { argb: "FF10B981" } },
  });
  wsInv.columns = [
    { header: "Référence", key: "reference", width: 18 },
    { header: "Statut", key: "status", width: 14 },
    { header: "Montant TTC (€)", key: "amount", width: 16 },
    { header: "Échéance", key: "due", width: 14 },
    { header: "Créée le", key: "created", width: 14 },
  ];
  wsInv.getRow(1).font = { bold: true };
  for (const r of invoices) {
    wsInv.addRow({
      reference: r.reference,
      status: r.status,
      amount: ((r.amount_ttc_cents ?? 0) / 100).toFixed(2),
      due: r.due_date
        ? new Date(r.due_date).toLocaleDateString("fr-FR")
        : "",
      created: r.created_at
        ? new Date(r.created_at).toLocaleDateString("fr-FR")
        : "",
    });
  }

  const wsExp = workbook.addWorksheet("Dépenses", {
    properties: { tabColor: { argb: "FFEF4444" } },
  });
  wsExp.columns = [
    { header: "Libellé", key: "label", width: 36 },
    { header: "Statut", key: "status", width: 14 },
    { header: "Montant TTC (€)", key: "amount", width: 16 },
    { header: "Date", key: "expense_date", width: 14 },
    { header: "Catégorie", key: "category", width: 20 },
  ];
  wsExp.getRow(1).font = { bold: true };
  for (const r of expenses) {
    wsExp.addRow({
      label: r.label,
      status: r.status,
      amount: ((r.amount_ttc_cents ?? 0) / 100).toFixed(2),
      expense_date: r.expense_date
        ? new Date(r.expense_date).toLocaleDateString("fr-FR")
        : "",
      category: r.category ?? "",
    });
  }

  const buf = await workbook.xlsx.writeBuffer();
  const fname = `loc-inter-tp-compta-${year}-${String(month).padStart(2, "0")}.xlsx`;

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fname}"`,
    },
  });
}
