import type { Row } from "@content/tables";

type Purchase = Row<"purchases">;

export interface LedgerSummary {
  purchases: number;
  deliveries: number;
  itemsDelivered: number;
  familiesReached: number;
  placesReached: number;
  currency: string;
  spent: number;
  byCategory: { category: Purchase["category"]; spent: number; share: number }[];
}

function purchaseAmount(purchase: Purchase, summaryCurrency: string): number {
  if (purchase.currency === summaryCurrency) {
    return purchase.amount;
  }
  if (summaryCurrency === "EUR") {
    return purchase.amount_eur ?? 0;
  }
  return 0;
}

export function summarizeLedger(purchases: Purchase[]): LedgerSummary {
  const delivered = purchases.filter((purchase) => purchase.status === "delivered");
  const usesEur =
    purchases.length === 0 ||
    purchases.some((purchase) => purchase.currency === "EUR" || purchase.amount_eur !== undefined);
  const currency = usesEur ? "EUR" : purchases[0].currency;
  const spent = purchases.reduce((total, purchase) => total + purchaseAmount(purchase, currency), 0);
  const totals = new Map<Purchase["category"], number>();
  for (const purchase of purchases) {
    totals.set(purchase.category, (totals.get(purchase.category) ?? 0) + purchaseAmount(purchase, currency));
  }
  return {
    purchases: purchases.length,
    deliveries: delivered.length,
    itemsDelivered: delivered.reduce((total, purchase) => total + purchase.quantity, 0),
    familiesReached: delivered.reduce((total, purchase) => total + (purchase.families_reached ?? 0), 0),
    placesReached: new Set(delivered.map((purchase) => purchase.location_id)).size,
    currency,
    spent,
    byCategory: [...totals.entries()]
      .map(([category, amount]) => ({ category, spent: amount, share: spent > 0 ? amount / spent : 0 }))
      .sort((first, second) => second.spent - first.spent)
  };
}

export function photoPreviewUrl(url: string): string {
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (driveMatch) {
    return `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w1200`;
  }
  return url;
}

export function newestFirst<Entry extends { date: string }>(entries: Entry[]): Entry[] {
  return [...entries].sort((first, second) => second.date.localeCompare(first.date));
}
