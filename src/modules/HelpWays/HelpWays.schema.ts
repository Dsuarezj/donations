import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const helpWaysSchema = moduleBase.extend({
  type: z.literal("help-ways"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  ways: z
    .array(
      z.object({
        title: localized,
        text: localized,
        icon: z.string().default("heart"),
        action: action.optional(),
        share: z.boolean().default(false)
      })
    )
    .min(1)
});
