import { fallbackLang, type Lang } from "./config";

export type Localized = Partial<Record<Lang, string>>;

export function localize(value: Localized | string | undefined, lang: Lang): string {
  if (value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  return value[lang] || value[fallbackLang] || "";
}

export function pick(row: Record<string, unknown>, field: string, lang: Lang): string {
  const value = row[`${field}_${lang}`] || row[`${field}_${fallbackLang}`];
  return typeof value === "string" ? value : "";
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
