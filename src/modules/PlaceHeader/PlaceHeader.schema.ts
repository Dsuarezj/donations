import { z } from "astro/zod";
import { action, moduleBase } from "../../minga/fields";

export const placeHeaderSchema = moduleBase.extend({
  type: z.literal("place-header"),
  primary: action
});
