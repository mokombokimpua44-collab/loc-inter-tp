import { DEPOSIT_RATIO, formatEUR } from "@/lib/constants";

export function PaymentSplit({
  totalTtcCents,
}: {
  totalTtcCents: number;
}) {
  const deposit = Math.round(totalTtcCents * DEPOSIT_RATIO);
  const balance = totalTtcCents - deposit;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-success/25 bg-success/10 p-4">
        <p className="text-xs font-semibold text-success">
          Acompte {Math.round(DEPOSIT_RATIO * 100)} %
        </p>
        <p className="text-2xl font-bold text-success">{formatEUR(deposit)}</p>
      </div>
      <div className="rounded-xl border bg-muted/50 p-4">
        <p className="text-xs font-medium text-muted-foreground">Solde</p>
        <p className="text-2xl font-bold">{formatEUR(balance)}</p>
      </div>
    </div>
  );
}
