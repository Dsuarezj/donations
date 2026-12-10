import { getCollection } from "astro:content";
import { WHYDONATE_URL } from "@config/site";
import type { Lang } from "@i18n/config";
import { localizedPath } from "@i18n/paths";
import { translateAll } from "@i18n/ui";
import type { Action, Link } from "@minga/fields";

export interface ResolvedLink {
  href: string;
  external: boolean;
  donate: boolean;
}

export const PLACES_PAGE_ID = "places";

export const DONATE_ACTION: Action = { label: translateAll("common.donate"), to: { donate: "monthly" } };

export async function getPageHref(pageId: string, lang: Lang): Promise<string> {
  const pages = await getCollection("pages");
  const page = pages.find((candidate) => candidate.id === pageId);
  if (!page) {
    throw new Error(`Unknown page "${pageId}".`);
  }
  return localizedPath(lang, page.data.path[lang]);
}

export async function getPlaceHref(placeId: string, lang: Lang): Promise<string> {
  return `${await getPageHref(PLACES_PAGE_ID, lang)}${placeId}/`;
}

export async function resolveLink(link: Link, lang: Lang): Promise<ResolvedLink> {
  if ("donate" in link) {
    return { href: WHYDONATE_URL, external: true, donate: true };
  }
  if ("page" in link) {
    const href = await getPageHref(link.page, lang);
    return { href: link.anchor ? `${href}#${link.anchor}` : href, external: false, donate: false };
  }
  if ("place" in link) {
    return { href: await getPlaceHref(link.place, lang), external: false, donate: false };
  }
  if ("anchor" in link) {
    return { href: `#${link.anchor}`, external: false, donate: false };
  }
  return { href: link.url, external: true, donate: false };
}
