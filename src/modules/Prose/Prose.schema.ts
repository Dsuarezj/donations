import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const proseSchema = moduleBase.extend({
  type: z.literal("prose"),
  heading: localized.optional(),
  body: localized
});
