import { z } from "astro/zod";
import { severities } from "../../content/tables";
import { action, localized, moduleBase } from "../../minga/fields";

export const crisisMapSchema = moduleBase.extend({
  type: z.literal("crisis-map"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  severities: z.array(z.enum(severities)).default([...severities]),
  limit: z.number().int().positive().optional(),
  alerts: z.boolean().default(true),
  /** "split" puts the map on the right half of the section, full height, on wide screens. */
  layout: z.enum(["stacked", "split"]).default("stacked"),
  action: action.optional()
});
