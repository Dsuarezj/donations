import { requiresConsent } from "@services/consent";
import { describe, expect, it } from "vitest";

describe("requiresConsent", () => {
  it("should require consent when the time zone is in Europe", () => {
    expect(requiresConsent("Europe/Madrid")).toBe(true);
    expect(requiresConsent("Europe/Berlin")).toBe(true);
    expect(requiresConsent("Europe/London")).toBe(true);
  });

  it("should require consent when the time zone is a European Atlantic island", () => {
    expect(requiresConsent("Atlantic/Canary")).toBe(true);
    expect(requiresConsent("Atlantic/Azores")).toBe(true);
    expect(requiresConsent("Atlantic/Madeira")).toBe(true);
  });

  it("should not require consent when the time zone is outside Europe", () => {
    expect(requiresConsent("America/Guayaquil")).toBe(false);
    expect(requiresConsent("Pacific/Galapagos")).toBe(false);
    expect(requiresConsent("America/New_York")).toBe(false);
  });

  it("should require consent when the time zone is unknown", () => {
    expect(requiresConsent(undefined)).toBe(true);
    expect(requiresConsent("")).toBe(true);
  });
});
