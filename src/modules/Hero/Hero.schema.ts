import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const heroSchema = moduleBase.extend({
  type: z.literal("hero"),
  eyebrow: localized,
  title: localized,
  lead: localized,
  image: z.string().optional(),
  imageAlt: localized.optional(),
  credit: z.string().optional(),
  figures: z.array(z.string()).default([]),
  primary: action,
  secondary: action.optional(),
  note: localized.optional()
});
