import Closing from "@modules/Closing/Closing.astro";
import CollectionPoints from "@modules/CollectionPoints/CollectionPoints.astro";
import CrisisMap from "@modules/CrisisMap/CrisisMap.astro";
import DonateBand from "@modules/DonateBand/DonateBand.astro";
import Faq from "@modules/Faq/Faq.astro";
import Gallery from "@modules/Gallery/Gallery.astro";
import GivingLevels from "@modules/GivingLevels/GivingLevels.astro";
import HelpWays from "@modules/HelpWays/HelpWays.astro";
import Hero from "@modules/Hero/Hero.astro";
import Impact from "@modules/Impact/Impact.astro";
import Ledger from "@modules/Ledger/Ledger.astro";
import NeedsBoard from "@modules/NeedsBoard/NeedsBoard.astro";
import OfficialReport from "@modules/OfficialReport/OfficialReport.astro";
import PageHeader from "@modules/PageHeader/PageHeader.astro";
import PlaceHeader from "@modules/PlaceHeader/PlaceHeader.astro";
import PlaceList from "@modules/PlaceList/PlaceList.astro";
import PlaceStory from "@modules/PlaceStory/PlaceStory.astro";
import Prose from "@modules/Prose/Prose.astro";
import Recurring from "@modules/Recurring/Recurring.astro";
import Situation from "@modules/Situation/Situation.astro";
import Steps from "@modules/Steps/Steps.astro";
import StoryStream from "@modules/StoryStream/StoryStream.astro";
import Testimonials from "@modules/Testimonials/Testimonials.astro";
import Updates from "@modules/Updates/Updates.astro";
import type { Module } from "./schema";

type ModuleComponent = (props: any) => any;

export const registry: Record<Module["type"], ModuleComponent> = {
  hero: Hero,
  "page-header": PageHeader,
  situation: Situation,
  steps: Steps,
  impact: Impact,
  "needs-board": NeedsBoard,
  "crisis-map": CrisisMap,
  "place-list": PlaceList,
  ledger: Ledger,
  "giving-levels": GivingLevels,
  recurring: Recurring,
  gallery: Gallery,
  testimonials: Testimonials,
  updates: Updates,
  "help-ways": HelpWays,
  "collection-points": CollectionPoints,
  faq: Faq,
  closing: Closing,
  "story-stream": StoryStream,
  "place-header": PlaceHeader,
  "place-story": PlaceStory,
  "donate-band": DonateBand,
  prose: Prose,
  "official-report": OfficialReport
};
