import type { MoneyLineItem } from "../data/types";

export const DEFAULT_TAX_RATE = 0.07;

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function moneyFromText(v: string) {
  const s = String(v ?? "").replace(/[^0-9.]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function computeTotals(lines: MoneyLineItem[], taxRate = DEFAULT_TAX_RATE) {
  const subtotal = round2(
    (lines ?? []).reduce((sum, l) => sum + (Number.isFinite(l.amount) ? l.amount : 0), 0)
  );
  const tax = round2(subtotal * taxRate);
  const total = round2(subtotal + tax);
  return { subtotal, tax, total };
}

export function formatMoney(n: number) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
}
