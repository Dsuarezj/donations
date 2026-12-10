import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

/** A figure from the figures table, optionally with a shorter label for this section. */
const figureRef = z.object({ id: z.string(), label: localized.optional(), highlight: z.boolean().default(false) });

export const situationSchema = moduleBase.extend({
  type: z.literal("situation"),
  eyebrow: localized.optional(),
  heading: localized,
  /** The numbers shown in a band under the heading, with their sources listed once below it. */
  figures: z.array(figureRef).default([]),
  /** Short titled blocks that explain the situation: where, what is missing, why it matters. */
  points: z.array(z.object({ icon: z.string().default("check"), title: localized, text: localized })).default([]),
  /** What comes next, with its source. */
  outlook: z.object({ title: localized, text: localized, sourceName: localized, sourceUrl: z.url() }).optional()
});
