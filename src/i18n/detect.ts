import { fallbackLang, isLang, type Lang } from "./config";

export function resolveLanguage(stored: string | null | undefined, deviceLanguages: readonly string[]): Lang {
  if (isLang(stored)) {
    return stored;
  }
  for (const tag of deviceLanguages) {
    const base = String(tag).toLowerCase().split("-")[0];
    if (isLang(base)) {
      return base;
    }
  }
  return fallbackLang;
}
