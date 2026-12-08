import { z } from "astro/zod";
import { localized, moduleBase } from "../../minga/fields";

export const placeStorySchema = moduleBase.extend({
  type: z.literal("place-story"),
  heading: localized,
  sourcesHeading: localized
});
