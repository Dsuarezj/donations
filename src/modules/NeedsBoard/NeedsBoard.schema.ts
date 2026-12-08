import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const needsBoardSchema = moduleBase.extend({
  type: z.literal("needs-board"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  action: action.optional()
});
