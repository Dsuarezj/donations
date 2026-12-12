import { getCollection } from "astro:content";
import { fallbackLang, type Lang, languages } from "@i18n/config";
import { localizedPath } from "@i18n/paths";
import { getPlaces } from "@services/content";
import { PLACES_PAGE_ID } from "@services/links";
import type { APIRoute } from "astro";

function formatUrlEntry(alternates: Record<Lang, string>, site: URL): string {
  const absolute = (path: string) => new URL(path, site).href;
  const alternateLinks = [
    ...languages.map(
      (code) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${absolute(alternates[code])}" />`
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${absolute(alternates[fallbackLang])}" />`
  ].join("\n");

  return languages
    .map((code) => `  <url>\n    <loc>${absolute(alternates[code])}</loc>\n${alternateLinks}\n  </url>`)
    .join("\n");
}

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    throw new Error("Astro site URL is required to generate sitemap.xml.");
  }

  const pages = await getCollection("pages");
  const places = await getPlaces();
  const placesPage = pages.find((page) => page.id === PLACES_PAGE_ID);
  if (!placesPage) {
    throw new Error('The pages collection needs a "places" page.');
  }

  const placesSlug = Object.fromEntries(languages.map((lang) => [lang, placesPage.data.path[lang] ?? ""])) as Record<
    Lang,
    string
  >;

  const pageAlternates = pages
    .filter((page) => page.data.template === "page")
    .map(
      (page) =>
        Object.fromEntries(languages.map((lang) => [lang, localizedPath(lang, page.data.path[lang])])) as Record<
          Lang,
          string
        >
    );

  const placeAlternates = places.map(
    (place) =>
      Object.fromEntries(languages.map((lang) => [lang, localizedPath(lang, placesSlug[lang], place.id)])) as Record<
        Lang,
        string
      >
  );

  const entries = [...pageAlternates, ...placeAlternates].map((alternates) => formatUrlEntry(alternates, site));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
