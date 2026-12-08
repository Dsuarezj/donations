import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const collectionPointsSchema = moduleBase.extend({
  type: z.literal("collection-points"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  emptyText: localized,
  disclaimer: localized
});
