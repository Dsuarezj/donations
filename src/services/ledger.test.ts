import type { Row } from "@content/tables";
import { describe, expect, it } from "vitest";
import { newestFirst, photoPreviewUrl, summarizeLedger } from "./ledger";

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
    receipt_url: [],
    photo: [],
    item_en: "Hygiene kits",
    ...overrides
  } as Row<"purchases">;
}

describe("summarizeLedger", () => {
  it("should count only delivered purchases as impact", () => {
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

  it("should sum USD purchases directly in USD when amount_eur is not provided", () => {
    const summary = summarizeLedger([
      purchase({ currency: "USD", amount: 30, category: "shelter" }),
      purchase({ currency: "USD", amount: 40, category: "water" })
    ]);
    expect(summary.currency).toBe("USD");
    expect(summary.spent).toBe(70);
    expect(summary.byCategory).toEqual([
      { category: "water", spent: 40, share: 40 / 70 },
      { category: "shelter", spent: 30, share: 30 / 70 }
    ]);
  });

  it("should add dollar purchases using their euro equivalent when euro amounts are present", () => {
    const summary = summarizeLedger([
      purchase({ currency: "USD", amount: 412.5, amount_eur: 378, category: "baby" }),
      purchase({ currency: "USD", amount: 50, category: "baby" }),
      purchase({ amount: 122 })
    ]);
    expect(summary.currency).toBe("EUR");
    expect(summary.spent).toBe(500);
    expect(summary.byCategory).toEqual([
      { category: "baby", spent: 378, share: 0.756 },
      { category: "hygiene", spent: 122, share: 0.244 }
    ]);
  });

  it("should handle a campaign with no purchases", () => {
    expect(summarizeLedger([])).toMatchObject({ purchases: 0, spent: 0, currency: "EUR", byCategory: [] });
  });
});

describe("photoPreviewUrl", () => {
  it("should convert Google Drive file links into embeddable thumbnail URLs", () => {
    expect(photoPreviewUrl("https://drive.google.com/file/d/1AbCdEfGhIj/view?usp=sharing")).toBe(
      "https://drive.google.com/thumbnail?id=1AbCdEfGhIj&sz=w1200"
    );
  });

  it("should leave regular image URLs unchanged", () => {
    expect(photoPreviewUrl("https://example.com/box.jpg")).toBe("https://example.com/box.jpg");
  });
});

describe("newestFirst", () => {
  it("should order entries by date without changing the original list", () => {
    const entries = [{ date: "2026-12-08" }, { date: "2026-12-15" }];
    expect(newestFirst(entries).map((entry) => entry.date)).toEqual(["2026-12-15", "2026-12-08"]);
    expect(entries[0].date).toBe("2026-12-08");
  });
});
