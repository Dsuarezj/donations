import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const gallerySchema = moduleBase.extend({
  type: z.literal("gallery"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  limit: z.number().int().positive().optional()
});
