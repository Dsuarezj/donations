import type { APIRoute } from "astro";
import { site } from "@config/site";
import { withBase } from "@i18n/paths";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${site.name.es} · ${site.name.en}`,
      short_name: site.shortName,
      description: "Ayuda directa para las familias afectadas por El Niño en Ecuador.",
      start_url: withBase("/"),
      scope: withBase("/"),
      display: "standalone",
      background_color: site.backgroundColor,
      theme_color: site.themeColor,
      icons: [
        { src: withBase("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
        { src: withBase("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
        { src: withBase("/icons/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" }
      ]
    }),
    { headers: { "Content-Type": "application/manifest+json" } }
  );
