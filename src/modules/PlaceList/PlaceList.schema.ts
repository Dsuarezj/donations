import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const placeListSchema = moduleBase.extend({
  type: z.literal("place-list"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional()
});
