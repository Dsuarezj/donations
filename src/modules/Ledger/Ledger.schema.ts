import { z } from "astro/zod";
import { action, localized, moduleBase } from "../../minga/fields";

export const ledgerSchema = moduleBase.extend({
  type: z.literal("ledger"),
  eyebrow: localized.optional(),
  heading: localized,
  lead: localized.optional(),
  emptyTitle: localized,
  emptyText: localized,
  limit: z.number().int().positive().optional(),
  action: action.optional()
});
