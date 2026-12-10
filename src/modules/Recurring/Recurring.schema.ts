import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const recurringSchema = moduleBase.extend({
  type: z.literal("recurring"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized,
  // The animated line: supplies leave the donor and keep arriving at the places, at a steady beat.
  flow: z.object({
    from: localized,
    to: localized,
    // Need icons that travel along the line (names from the Icon component).
    icons: z.array(z.string()).min(3).max(8)
  }),
  // What a monthly gift keeps doing. The outcome leads; the amount and the detail come from the `estimates` table.
  levels: z
    .object({
      heading: localized,
      items: z.array(z.object({ id: z.string(), icon: z.string().optional(), outcome: localized })).min(1),
      disclaimer: localized
    })
    .optional(),
  reassurance: localized.optional(),
  action: action,
  secondary: action.optional()
});
