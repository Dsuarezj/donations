import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, formatNumber } from "./format";

describe("formatNumber", () => {
  it("groups thousands in Spanish even for four-digit numbers", () => {
    expect(formatNumber(9302, "es")).toBe("9.302");
    expect(formatNumber(180026, "en")).toBe("180,026");
  });
});

describe("formatMoney", () => {
  it("shows whole amounts without decimals and keeps cents when present", () => {
    expect(formatMoney(1840, "EUR", "es").replace(/\s/g, " ")).toBe("1.840 €");
    expect(formatMoney(412.5, "USD", "en")).toBe("US$412.50");
  });
});

describe("formatDate", () => {
  it("does not shift the day with the build machine time zone", () => {
    expect(formatDate("2026-12-05", "es")).toBe("5 de diciembre de 2026");
    expect(formatDate("2026-12-05", "en", "short")).toBe("5 Dec 2026");
  });
});
