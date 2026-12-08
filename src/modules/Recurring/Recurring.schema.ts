import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const recurringSchema = moduleBase.extend({
  type: z.literal("recurring"),
  eyebrow: localized.optional(),
  heading: localized,
  body: localized,
  points: z.array(z.object({ title: localized, text: localized, icon: z.string().default("repeat") })).default([]),
  image: z.string().optional(),
  action: action,
  secondary: action.optional()
});
