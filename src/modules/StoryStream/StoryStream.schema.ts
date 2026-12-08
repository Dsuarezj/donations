import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const storyStreamSchema = moduleBase.extend({
  type: z.literal("story-stream"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  limit: z.number().int().positive().default(3)
});
