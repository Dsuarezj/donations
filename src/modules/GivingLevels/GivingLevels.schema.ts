import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const givingLevelsSchema = moduleBase.extend({
  type: z.literal("giving-levels"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  disclaimer: localized,
  action: action
});
