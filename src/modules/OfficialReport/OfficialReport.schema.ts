import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const officialReportSchema = moduleBase.extend({
  type: z.literal("official-report"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional()
});
