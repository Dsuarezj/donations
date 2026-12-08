import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const pageHeaderSchema = moduleBase.extend({
  type: z.literal("page-header"),
  eyebrow: localized.optional(),
  title: localized,
  lead: localized.optional()
});
