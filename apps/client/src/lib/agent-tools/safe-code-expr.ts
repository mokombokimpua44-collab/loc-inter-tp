/**
 * Pas d'exécution de code arbitraire : uniquement expressions numériques (+ - * / ( ) et espaces).
 */
export function evaluateSafeNumericExpression(expr: string): {
  ok: boolean;
  value?: number;
  error?: string;
} {
  const raw = expr.trim();
  if (!raw || raw.length > 200) {
    return { ok: false, error: "Expression vide ou trop longue." };
  }
  if (!/^[\d\s+\-*/().]+$/.test(raw)) {
    return {
      ok: false,
      error:
        "Caractères non autorisés. Utilisez uniquement chiffres et + - * / ( ).",
    };
  }

  try {
    const fn = new Function(`"use strict"; return (${raw});`);
    const value = fn();
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false, error: "Résultat non numérique." };
    }
    return { ok: true, value };
  } catch {
    return { ok: false, error: "Expression invalide." };
  }
}
