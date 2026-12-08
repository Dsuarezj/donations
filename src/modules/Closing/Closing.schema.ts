import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const closingSchema = moduleBase.extend({
  type: z.literal("closing"),
  title: localized,
  text: localized,
  action: action,
  secondary: action.optional(),
  share: z.boolean().default(true),
  image: z.string().optional(),
  credit: z.string().optional()
});
