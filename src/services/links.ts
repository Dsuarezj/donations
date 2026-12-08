import { getCollection } from "astro:content";
import type { Lang } from "@i18n/config";
import { localizedPath } from "@i18n/paths";
import type { Link } from "@minga/fields";
import { getCampaign } from "./content";

export interface ResolvedLink {
  href: string;
  external: boolean;
  donate: boolean;
}

export const PLACES_PAGE_ID = "places";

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
    const campaign = await getCampaign();
    const href = link.donate === "monthly" ? (campaign.donate_monthly_url ?? campaign.donate_url) : campaign.donate_url;
    return { href, external: true, donate: true };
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
