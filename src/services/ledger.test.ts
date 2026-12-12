import type { Row } from "@content/tables";
import { describe, expect, it } from "vitest";
import { newestFirst, summarizeLedger } from "./ledger";

function purchase(overrides: Partial<Row<"purchases">>): Row<"purchases"> {
  return {
    id: "p",
    date: "2026-12-12",
    location_id: "san-vicente",
    category: "hygiene",
    quantity: 10,
    amount: 100,
    currency: "EUR",
    status: "delivered",
    item_en: "Hygiene kits",
    ...overrides
  } as Row<"purchases">;
}

describe("summarizeLedger", () => {
  it("counts only delivered purchases as impact", () => {
    const summary = summarizeLedger([
      purchase({ quantity: 60, families_reached: 60 }),
      purchase({ quantity: 45, families_reached: 45, location_id: "chone" }),
      purchase({ quantity: 120, status: "in_transit", location_id: "esmeraldas" })
    ]);
    expect(summary).toMatchObject({
      purchases: 3,
      deliveries: 2,
      itemsDelivered: 105,
      familiesReached: 105,
      placesReached: 2
    });
  });

  it("adds dollar purchases using their euro equivalent", () => {
    const summary = summarizeLedger([
      purchase({ currency: "USD", amount: 412.5, amount_eur: 378, category: "baby" }),
      purchase({ currency: "USD", amount: 50, category: "baby" }),
      purchase({ amount: 122 })
    ]);
    expect(summary.spentEur).toBe(500);
    expect(summary.byCategory).toEqual([
      { category: "baby", spentEur: 378, share: 0.756 },
      { category: "hygiene", spentEur: 122, share: 0.244 }
    ]);
  });

  it("handles a campaign with no purchases", () => {
    expect(summarizeLedger([])).toMatchObject({ purchases: 0, spentEur: 0, byCategory: [] });
  });
});

describe("newestFirst", () => {
  it("orders entries by date without changing the original list", () => {
    const entries = [{ date: "2026-12-08" }, { date: "2026-12-15" }];
    expect(newestFirst(entries).map((entry) => entry.date)).toEqual(["2026-12-15", "2026-12-08"]);
    expect(entries[0].date).toBe("2026-12-08");
  });
});
