import type { Row } from "@content/tables";
import { placeKey, type SitrepEvent, type SitrepProvince, type SitrepSnapshot } from "../gateways/sngr-sitrep.ts";

type Place = Row<"locations">;
type Figure = Row<"figures">;

export const ALERT_WINDOW_DAYS = 21;
export const ALERT_MIN_PEOPLE = 300;
const DAY_MS = 86400000;

export type CantonCoordinates = Record<string, { lat: number; lng: number }>;

export interface OfficialAlert {
  id: string;
  province: string;
  canton: string;
  date: string;
  kinds: string[];
  events: number;
  people: number;
  estimated: number;
  deaths: number;
  lat?: number;
  lng?: number;
}

export function cantonKey(province: string, canton: string): string {
  return `${placeKey(province)}/${placeKey(canton)}`;
}

export function officialSourceName(snapshot: SitrepSnapshot): string {
  return `SNGR, Informe de Situación n.º ${snapshot.report.number}`;
}

const NATIONAL_VALUES: Record<string, (snapshot: SitrepSnapshot) => number> = {
  impacted: (snapshot) => snapshot.national.impacted,
  affected: (snapshot) => snapshot.national.affected,
  displaced: (snapshot) => snapshot.national.displaced,
  deaths: (snapshot) => snapshot.national.deaths,
  homes_affected: (snapshot) => snapshot.national.homesAffected,
  homes_destroyed: (snapshot) => snapshot.national.homesDestroyed,
  events: (snapshot) => snapshot.national.events,
  cantons: (snapshot) => snapshot.national.cantons,
  sheltered_people: (snapshot) => snapshot.national.shelteredPeople
};

export function withOfficialFigure(figure: Figure, snapshot: SitrepSnapshot): Figure {
  const read = figure.official_key ? NATIONAL_VALUES[figure.official_key] : undefined;
  if (!read || snapshot.report.publishedOn < figure.as_of) {
    return figure;
  }
  const value = read(snapshot);
  if (value <= 0) {
    return figure;
  }
  return {
    ...figure,
    value,
    approximate: false,
    as_of: snapshot.report.publishedOn,
    source_name: officialSourceName(snapshot),
    source_url: snapshot.report.url
  };
}

function eventPeople(event: SitrepEvent): number {
  return event.affected + event.displaced;
}

function coversCanton(place: Place, province: string, canton: string): boolean {
  return (
    Boolean(place.official_province) &&
    placeKey(place.official_province ?? "") === placeKey(province) &&
    place.official_cantons.some((name) => placeKey(name) === placeKey(canton))
  );
}

function shelteredPeople(place: Place, snapshot: SitrepSnapshot): number {
  return snapshot.shelters
    .filter(
      (shelter) =>
        placeKey(shelter.province) === placeKey(place.official_province ?? "") &&
        place.official_cantons.some((canton) => `${placeKey(shelter.place)} `.startsWith(`${placeKey(canton)} `))
    )
    .reduce((people, shelter) => people + shelter.people, 0);
}

export function withOfficialPlaceFigures(place: Place, snapshot: SitrepSnapshot): Place {
  if (!place.official_figures || !place.official_province || snapshot.report.publishedOn < (place.figures_as_of ?? "")) {
    return place;
  }
  const sheltered = shelteredPeople(place, snapshot) || undefined;

  if (place.official_figures === "province") {
    const province = snapshot.provinces.find((candidate) => placeKey(candidate.name) === placeKey(place.official_province ?? ""));
    if (!province) {
      return place;
    }
    return {
      ...place,
      people_affected: province.impacted,
      families_affected: province.familiesAffected + province.familiesDisplaced,
      homes_affected: province.homesAffected,
      sheltered,
      figures_as_of: snapshot.report.publishedOn
    };
  }

  const [largest] = snapshot.events
    .filter((event) => coversCanton(place, event.province, event.canton))
    .sort((first, second) => eventPeople(second) - eventPeople(first));
  if (!largest || eventPeople(largest) === 0) {
    return place;
  }
  return {
    ...place,
    people_affected: eventPeople(largest),
    families_affected: largest.families || place.families_affected,
    homes_affected: largest.homesAffected || place.homes_affected,
    sheltered,
    figures_as_of: snapshot.report.publishedOn
  };
}

export function latestEventDate(place: Place, snapshot: SitrepSnapshot): string | undefined {
  const eventDates = snapshot.events.filter((event) => coversCanton(place, event.province, event.canton)).map((event) => event.date);
  const knownDates = [place.event_date, place.latest_event_on, ...eventDates].filter((date): date is string => Boolean(date));
  return knownDates.sort().at(-1);
}

export function rankProvinces(snapshot: SitrepSnapshot): SitrepProvince[] {
  return snapshot.provinces.filter((province) => province.impacted > 0).sort((first, second) => second.impacted - first.impacted);
}

export function findOfficialAlerts(snapshot: SitrepSnapshot, places: Place[], coordinates: CantonCoordinates): OfficialAlert[] {
  const reportDay = Date.parse(snapshot.report.publishedOn);
  const grouped = new Map<string, OfficialAlert>();

  for (const event of snapshot.events) {
    const age = (reportDay - Date.parse(event.date)) / DAY_MS;
    if (age > ALERT_WINDOW_DAYS || places.some((place) => coversCanton(place, event.province, event.canton))) {
      continue;
    }
    const key = cantonKey(event.province, event.canton);
    const alert = grouped.get(key) ?? {
      id: key.replace(/[^a-z0-9]+/g, "-"),
      province: event.province,
      canton: event.canton,
      date: event.date,
      kinds: [],
      events: 0,
      people: 0,
      estimated: 0,
      deaths: 0,
      ...coordinates[key]
    };
    alert.events += 1;
    alert.people += eventPeople(event);
    alert.estimated += event.estimated;
    alert.deaths += event.deaths;
    alert.date = event.date > alert.date ? event.date : alert.date;
    if (!alert.kinds.includes(event.kind)) {
      alert.kinds.push(event.kind);
    }
    grouped.set(key, alert);
  }

  return [...grouped.values()]
    .filter((alert) => alert.people >= ALERT_MIN_PEOPLE || alert.estimated >= ALERT_MIN_PEOPLE || alert.deaths > 0)
    .sort((first, second) => second.people + second.estimated - (first.people + first.estimated));
}
