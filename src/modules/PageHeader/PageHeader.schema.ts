import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const pageHeaderSchema = moduleBase.extend({
  type: z.literal("page-header"),
  eyebrow: localized.optional(),
  /** A word or phrase between asterisks, like `*cientos*`, shows in blue italics, as on the home page. */
  title: localized,
  lead: localized.optional(),
  /** Optional photo behind the header: a file in src/assets/photos with its alt text and credit. */
  image: z.string().optional(),
  imageAlt: localized.optional(),
  credit: z.string().optional()
});
