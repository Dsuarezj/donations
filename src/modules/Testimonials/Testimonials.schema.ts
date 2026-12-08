import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const testimonialsSchema = moduleBase.extend({
  type: z.literal("testimonials"),
  eyebrow: localized.optional(),
  heading: localized
});
