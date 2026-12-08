import type { Row } from "@content/tables";

type Purchase = Row<"purchases">;

export interface LedgerSummary {
  purchases: number;
  deliveries: number;
  itemsDelivered: number;
  familiesReached: number;
  placesReached: number;
  spentEur: number;
  byCategory: { category: Purchase["category"]; spentEur: number; share: number }[];
}

export function purchaseAmountEur(purchase: Purchase): number {
  if (purchase.currency === "EUR") {
    return purchase.amount;
  }
  return purchase.amount_eur ?? 0;
}

export function summarizeLedger(purchases: Purchase[]): LedgerSummary {
  const delivered = purchases.filter((purchase) => purchase.status === "delivered");
  const spentEur = purchases.reduce((total, purchase) => total + purchaseAmountEur(purchase), 0);
  const totals = new Map<Purchase["category"], number>();
  for (const purchase of purchases) {
    totals.set(purchase.category, (totals.get(purchase.category) ?? 0) + purchaseAmountEur(purchase));
  }
  return {
    purchases: purchases.length,
    deliveries: delivered.length,
    itemsDelivered: delivered.reduce((total, purchase) => total + purchase.quantity, 0),
    familiesReached: delivered.reduce((total, purchase) => total + (purchase.families_reached ?? 0), 0),
    placesReached: new Set(delivered.map((purchase) => purchase.location_id)).size,
    spentEur,
    byCategory: [...totals.entries()]
      .map(([category, amount]) => ({ category, spentEur: amount, share: spentEur > 0 ? amount / spentEur : 0 }))
      .sort((first, second) => second.spentEur - first.spentEur)
  };
}

export function newestFirst<Entry extends { date: string }>(entries: Entry[]): Entry[] {
  return [...entries].sort((first, second) => second.date.localeCompare(first.date));
}
