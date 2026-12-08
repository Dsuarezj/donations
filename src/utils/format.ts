import { languageInfo, type Lang } from "@i18n/config";

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(languageInfo[lang].locale, { useGrouping: "always" }).format(value);
}

export function formatMoney(amount: number, currency: string, lang: Lang): string {
  return new Intl.NumberFormat(languageInfo[lang].locale, {
    style: "currency",
    currency,
    useGrouping: "always",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2
  }).format(amount);
}

export function formatDate(isoDate: string, lang: Lang, style: "long" | "short" = "long"): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat(languageInfo[lang].locale, {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}
