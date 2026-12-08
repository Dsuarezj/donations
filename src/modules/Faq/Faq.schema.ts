import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const faqSchema = moduleBase.extend({
  type: z.literal("faq"),
  eyebrow: localized.optional(),
  heading: localized,
  items: z.array(z.object({ question: localized, answer: localized })).min(1)
});
