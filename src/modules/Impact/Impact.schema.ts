import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const impactSchema = moduleBase.extend({
  type: z.literal("impact"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  startingTitle: localized,
  startingText: localized,
  action: action.optional(),
  secondary: action.optional()
});
