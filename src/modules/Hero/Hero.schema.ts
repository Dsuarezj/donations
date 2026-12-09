import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const heroSchema = moduleBase.extend({
  type: z.literal("hero"),
  eyebrow: localized,
  title: localized,
  lead: localized,
  image: z.string().optional(),
  mobileImage: z.string().optional(),
  imageAlt: localized.optional(),
  credit: z.string().optional(),
  pill: z.string().optional(),
  pillLabel: localized.optional(),
  primary: action,
  secondary: action.optional()
});
