import type { Lang } from "./config";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function withBase(path: string): string {
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function localizedPath(lang: Lang, ...segments: (string | undefined)[]): string {
  return withBase(`/${[lang, ...segments.filter(Boolean)].join("/")}/`);
}
