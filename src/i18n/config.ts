export const languages = ["en", "es"] as const;

export type Lang = (typeof languages)[number];

export const fallbackLang: Lang = "en";

export const LANGUAGE_STORAGE_KEY = "aql-language";

export const languageInfo: Record<Lang, { name: string; short: string; locale: string }> = {
  en: { name: "English", short: "EN", locale: "en-GB" },
  es: { name: "Español", short: "ES", locale: "es-ES" }
};

export function isLang(value: unknown): value is Lang {
  return languages.includes(value as Lang);
}
