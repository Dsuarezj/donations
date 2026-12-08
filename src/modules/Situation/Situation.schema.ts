import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const situationSchema = moduleBase.extend({
  type: z.literal("situation"),
  eyebrow: localized.optional(),
  heading: localized,
  body: localized,
  figures: z.array(z.string()).default([]),
  outlook: z.object({ title: localized, text: localized, sourceName: z.string(), sourceUrl: z.url() }).optional()
});
