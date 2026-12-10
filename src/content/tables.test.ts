import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { csvToRecords, toCsv } from "../utils/csv";
import { type TableName, tables } from "./tables";

describe("table schemas", () => {
  it("read a spreadsheet row of plain text the same way as a JSON row", () => {
    const fromJson = tables.locations.parse({
      id: "chone",
      published: true,
      lat: -0.698,
      lng: -80.094,
      severity: "moderate",
      people_affected: 966,
      field_contact: false,
      official_cantons: ["Chone"],
      official_figures: "canton",
      hashtags: ["Chone", "Manabi"],
      updated_on: "2026-12-08",
      name_en: "Chone",
      region_en: "Manabí province",
      headline_en: "The river overflowed.",
      summary_en: "Summary."
    });
    const fromSheet = tables.locations.parse({
      id: "chone",
      published: "TRUE",
      lat: "-0.698",
      lng: "-80,094",
      severity: "moderate",
      people_affected: "966",
      families_affected: "",
      field_contact: "FALSE",
      official_cantons: "Chone",
      official_figures: "canton",
      hashtags: "Chone, Manabi",
      updated_on: "2026-12-08",
      name_en: "Chone",
      name_es: "",
      region_en: "Manabí province",
      headline_en: "The river overflowed.",
      summary_en: "Summary."
    });
    expect(fromSheet).toEqual(fromJson);
  });

  it("accepts Spanish yes values for checkboxes", () => {
    const row = { id: "t", quote_en: "Thank you." };
    expect(tables.testimonials.parse({ ...row, published: "sí" }).published).toBe(true);
    expect(tables.testimonials.parse({ ...row, published: "" }).published).toBe(false);
  });

  it("rejects dates that are not YYYY-MM-DD and numbers with thousands separators", () => {
    const purchase = {
      id: "p",
      location_id: "x",
      category: "baby",
      quantity: "60",
      amount: "412.50",
      currency: "USD",
      status: "delivered",
      item_en: "Nappies"
    };
    expect(tables.purchases.safeParse({ ...purchase, date: "12/12/2026" }).success).toBe(false);
    expect(tables.purchases.safeParse({ ...purchase, date: "2026-12-12", amount: "1,250.00" }).success).toBe(false);
    expect(tables.purchases.parse({ ...purchase, date: "2026-12-12" })).toMatchObject({ quantity: 60, amount: 412.5 });
  });
});

describe("local data", () => {
  it.each(Object.keys(tables) as TableName[])("%s reads the same after a spreadsheet round trip", (name) => {
    const schema = tables[name];
    const rows: Record<string, unknown>[] = JSON.parse(readFileSync(`src/data/${name}.json`, "utf8"));
    const fromSheet = csvToRecords(toCsv(rows, Object.keys(schema.shape)));
    expect(fromSheet.map((row) => schema.parse(row))).toEqual(rows.map((row) => schema.parse(row)));
  });
});
