import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const updatesSchema = moduleBase.extend({
  type: z.literal("updates"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  limit: z.number().int().positive().optional()
});
