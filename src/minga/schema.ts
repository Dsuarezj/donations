import { z } from "astro/zod";
import { languages } from "../i18n/config";
import { closingSchema } from "../modules/Closing/Closing.schema";
import { collectionPointsSchema } from "../modules/CollectionPoints/CollectionPoints.schema";
import { crisisMapSchema } from "../modules/CrisisMap/CrisisMap.schema";
import { donateBandSchema } from "../modules/DonateBand/DonateBand.schema";
import { faqSchema } from "../modules/Faq/Faq.schema";
import { gallerySchema } from "../modules/Gallery/Gallery.schema";
import { givingLevelsSchema } from "../modules/GivingLevels/GivingLevels.schema";
import { helpWaysSchema } from "../modules/HelpWays/HelpWays.schema";
import { heroSchema } from "../modules/Hero/Hero.schema";
import { impactSchema } from "../modules/Impact/Impact.schema";
import { ledgerSchema } from "../modules/Ledger/Ledger.schema";
import { needsBoardSchema } from "../modules/NeedsBoard/NeedsBoard.schema";
import { officialReportSchema } from "../modules/OfficialReport/OfficialReport.schema";
import { pageHeaderSchema } from "../modules/PageHeader/PageHeader.schema";
import { placeHeaderSchema } from "../modules/PlaceHeader/PlaceHeader.schema";
import { placeListSchema } from "../modules/PlaceList/PlaceList.schema";
import { placeStorySchema } from "../modules/PlaceStory/PlaceStory.schema";
import { proseSchema } from "../modules/Prose/Prose.schema";
import { recurringSchema } from "../modules/Recurring/Recurring.schema";
import { situationSchema } from "../modules/Situation/Situation.schema";
import { stepsSchema } from "../modules/Steps/Steps.schema";
import { storyStreamSchema } from "../modules/StoryStream/StoryStream.schema";
import { testimonialsSchema } from "../modules/Testimonials/Testimonials.schema";
import { updatesSchema } from "../modules/Updates/Updates.schema";
import { localized } from "./fields";

export const moduleSchema = z.discriminatedUnion("type", [
  heroSchema,
  pageHeaderSchema,
  situationSchema,
  stepsSchema,
  impactSchema,
  needsBoardSchema,
  crisisMapSchema,
  placeListSchema,
  ledgerSchema,
  givingLevelsSchema,
  recurringSchema,
  gallerySchema,
  testimonialsSchema,
  updatesSchema,
  helpWaysSchema,
  collectionPointsSchema,
  faqSchema,
  closingSchema,
  storyStreamSchema,
  placeHeaderSchema,
  placeStorySchema,
  donateBandSchema,
  proseSchema,
  officialReportSchema
]);

export const pageSchema = z.object({
  template: z.enum(["page", "place"]).default("page"),
  path: z.partialRecord(z.enum(languages), z.string()),
  title: localized,
  description: localized,
  nav: z.object({ order: z.number(), label: localized }).optional(),
  modules: z.array(moduleSchema).min(1)
});

export type Module = z.infer<typeof moduleSchema>;
export type ModuleOf<Type extends Module["type"]> = Extract<Module, { type: Type }>;
export type Page = z.infer<typeof pageSchema>;
