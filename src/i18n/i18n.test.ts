import { describe, expect, it } from "vitest";
import { resolveLanguage } from "./detect";
import { localize, paragraphs, pick } from "./localize";
import { useTranslations } from "./ui";

describe("resolveLanguage", () => {
  it("prefers the language the visitor chose before", () => {
    expect(resolveLanguage("es", ["en-GB"])).toBe("es");
  });

  it("uses the first supported device language", () => {
    expect(resolveLanguage(null, ["de-DE", "es-EC", "en-US"])).toBe("es");
  });

  it("falls back to English for unsupported languages or an invalid stored value", () => {
    expect(resolveLanguage("fr", ["fr-FR", "de"])).toBe("en");
  });
});

describe("localize", () => {
  it("falls back to English when a translation is missing", () => {
    expect(localize({ en: "Water" }, "es")).toBe("Water");
    expect(pick({ item_en: "Soap", item_es: "" }, "item", "es")).toBe("Soap");
  });

  it("splits long text into paragraphs on blank lines", () => {
    expect(paragraphs("Uno.\n\nDos.\n \nTres.")).toEqual(["Uno.", "Dos.", "Tres."]);
  });
});

describe("useTranslations", () => {
  it("fills placeholders and keeps unknown keys visible", () => {
    const translate = useTranslations("es");
    expect(translate("common.asOf", { date: "6 dic 2026" })).toBe("al 6 dic 2026");
    expect(translate("missing.key")).toBe("missing.key");
  });
});
