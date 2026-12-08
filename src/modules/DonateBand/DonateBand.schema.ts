import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const donateBandSchema = moduleBase.extend({
  type: z.literal("donate-band"),
  title: localized,
  text: localized.optional(),
  action: action,
  secondary: action.optional()
});
