import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { tableLoader } from "./gateways/table-loader";
import { tables, type TableName } from "./content/tables";
import { pageSchema } from "./minga/schema";

function table<Name extends TableName>(name: Name) {
  return defineCollection({ loader: tableLoader(name), schema: tables[name] });
}

export const collections = {
  pages: defineCollection({
    loader: glob({ pattern: "*.yaml", base: "src/content/pages" }),
    schema: pageSchema
  }),
  campaign: table("campaign"),
  figures: table("figures"),
  locations: table("locations"),
  sources: table("sources"),
  needs: table("needs"),
  estimates: table("estimates"),
  purchases: table("purchases"),
  updates: table("updates"),
  collection_points: table("collection_points"),
  testimonials: table("testimonials"),
  gallery: table("gallery"),
  stream: table("stream")
};
