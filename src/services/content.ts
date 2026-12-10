import { getCollection } from "astro:content";
import type { Row, TableName } from "@content/tables";
import type { SitrepSnapshot } from "@gateways/sngr-sitrep";
import cantonCoordinates from "../data/official/cantons.json";
import sitrep from "../data/official/sitrep.json";
import {
  findOfficialAlerts,
  type OfficialAlert,
  officialSourceName,
  withOfficialFigure,
  withOfficialPlaceFigures
} from "./official";
import { SEVERITY_ORDER } from "./places";

export const officialSnapshot = sitrep as SitrepSnapshot;

const tableCache = new Map<TableName, Promise<unknown[]>>();

async function readRows<Name extends TableName>(name: Name): Promise<Row<Name>[]> {
  const entries = await getCollection(name);
  return entries.map((entry) => entry.data as Row<Name>);
}

export function getRows<Name extends TableName>(name: Name): Promise<Row<Name>[]> {
  if (!import.meta.env.PROD) {
    return readRows(name);
  }
  if (!tableCache.has(name)) {
    tableCache.set(name, readRows(name));
  }
  return tableCache.get(name) as Promise<Row<Name>[]>;
}

export async function getCampaign(): Promise<Row<"campaign">> {
  const [campaign] = await getRows("campaign");
  if (!campaign) {
    throw new Error("The campaign table needs one row.");
  }
  return campaign;
}

export async function getFigures(ids: string[]): Promise<Row<"figures">[]> {
  const figures = await getRows("figures");
  return ids.map((id) => {
    const figure = figures.find((candidate) => candidate.id === id);
    if (!figure) {
      throw new Error(`Unknown figure "${id}". Add it to the figures table.`);
    }
    return withOfficialFigure(figure, officialSnapshot);
  });
}

export async function getPlaces(): Promise<Row<"locations">[]> {
  const places = await getRows("locations");
  return places
    .filter((place) => place.published)
    .map((place) => withOfficialPlaceFigures(place, officialSnapshot))
    .sort(
      (first, second) =>
        (first.order ?? 999) - (second.order ?? 999) || SEVERITY_ORDER[first.severity] - SEVERITY_ORDER[second.severity]
    );
}

export interface PlaceSource {
  title: string;
  publisher: string;
  url: string;
  date?: string;
}

export async function getPlaceSources(place: Row<"locations">): Promise<PlaceSource[]> {
  const official = {
    title: officialSourceName(officialSnapshot),
    publisher: "Secretaría Nacional de Gestión de Riesgos",
    url: officialSnapshot.report.url,
    date: officialSnapshot.report.publishedOn
  };
  const reported = (await getRows("sources"))
    .filter((source) => source.location_id === place.id)
    .sort((first, second) => (second.date ?? "").localeCompare(first.date ?? ""));
  return [...(place.official_figures ? [official] : []), ...reported];
}

export async function getOfficialAlerts(): Promise<OfficialAlert[]> {
  return findOfficialAlerts(officialSnapshot, await getPlaces(), cantonCoordinates);
}
