import { fallbackLang, type Lang, languages } from "./config";
import type { Localized } from "./localize";
import en from "./ui/en.json";
import es from "./ui/es.json";

const dictionaries: Record<Lang, unknown> = { en, es };

function readPath(dictionary: unknown, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>((node, segment) => (node as Record<string, unknown> | undefined)?.[segment], dictionary);
}

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export function useTranslations(lang: Lang): Translate {
  return (key, values = {}) => {
    const template = readPath(dictionaries[lang], key) ?? readPath(dictionaries[fallbackLang], key);
    if (typeof template !== "string") {
      return key;
    }
    return template.replace(/\{(\w+)\}/g, (placeholder, name) => (name in values ? String(values[name]) : placeholder));
  };
}

export function translateAll(key: string): Localized {
  return Object.fromEntries(languages.map((lang) => [lang, useTranslations(lang)(key)]));
}
