import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const stepsSchema = moduleBase.extend({
  type: z.literal("steps"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  steps: z.array(z.object({ title: localized, text: localized, icon: z.string().default("check") })).min(1),
  action: action.optional()
});
