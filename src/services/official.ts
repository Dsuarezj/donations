import type { Row } from "@content/tables";
import { placeKey, type SitrepEvent, type SitrepProvince, type SitrepSnapshot } from "../gateways/sngr-sitrep.ts";

type Place = Row<"locations">;
type Figure = Row<"figures">;
type Need = Row<"needs">;

export const ALERT_WINDOW_DAYS = 21;
export const ALERT_MIN_PEOPLE = 300;
const CRITICAL_PEOPLE = 3000;
const CRITICAL_DEATHS = 3;
const HIGH_PEOPLE = 1000;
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
  if (
    !place.official_figures ||
    !place.official_province ||
    snapshot.report.publishedOn < (place.figures_as_of ?? "")
  ) {
    return place;
  }
  const sheltered = shelteredPeople(place, snapshot) || undefined;

  if (place.official_figures === "province") {
    const province = snapshot.provinces.find(
      (candidate) => placeKey(candidate.name) === placeKey(place.official_province ?? "")
    );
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
  const eventDates = snapshot.events
    .filter((event) => coversCanton(place, event.province, event.canton))
    .map((event) => event.date);
  const knownDates = [place.event_date, place.latest_event_on, ...eventDates].filter((date): date is string =>
    Boolean(date)
  );
  return knownDates.sort().at(-1);
}

export function rankProvinces(snapshot: SitrepSnapshot): SitrepProvince[] {
  return snapshot.provinces
    .filter((province) => province.impacted > 0)
    .sort((first, second) => second.impacted - first.impacted);
}

export function findOfficialAlerts(
  snapshot: SitrepSnapshot,
  places: Place[],
  coordinates: CantonCoordinates
): OfficialAlert[] {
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

function eventKey(event: SitrepEvent): string {
  return `${placeKey(event.province)}/${placeKey(event.canton)}/${placeKey(event.parish)}/${event.date}/${placeKey(event.kind)}`;
}

export function mergeSnapshots(previous: SitrepSnapshot | null, incoming: SitrepSnapshot): SitrepSnapshot {
  if (!previous) {
    return incoming;
  }
  const mergedEvents = new Map<string, SitrepEvent>();
  for (const event of previous.events) {
    mergedEvents.set(eventKey(event), event);
  }
  for (const event of incoming.events) {
    mergedEvents.set(eventKey(event), event);
  }
  const events = [...mergedEvents.values()].sort(
    (first, second) => second.date.localeCompare(first.date) || eventPeople(second) - eventPeople(first)
  );
  return {
    ...incoming,
    national: {
      ...incoming.national,
      provinces: incoming.national.provinces || previous.national.provinces,
      cantons: incoming.national.cantons || previous.national.cantons,
      parishes: incoming.national.parishes || previous.national.parishes
    },
    events
  };
}

function slugify(text: string): string {
  return placeKey(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function toHashtag(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

function alertSeverity(alert: OfficialAlert): Place["severity"] {
  const affectedCount = alert.people || alert.estimated;
  if (affectedCount >= CRITICAL_PEOPLE || alert.deaths >= CRITICAL_DEATHS) {
    return "critical";
  }
  if (affectedCount >= HIGH_PEOPLE || alert.deaths >= 1) {
    return "high";
  }
  return "moderate";
}

function uniquePlaceId(alert: OfficialAlert, takenIds: Set<string>): string {
  const base = slugify(alert.canton);
  if (!takenIds.has(base)) {
    return base;
  }
  return `${base}-${slugify(alert.province)}`;
}

function buildPlaceFromAlert(alert: OfficialAlert, snapshot: SitrepSnapshot, id: string, order: number): Place {
  const affectedCount = alert.people || alert.estimated;
  const formattedEs = affectedCount.toLocaleString("es-EC");
  const formattedEn = affectedCount.toLocaleString("en-GB");
  const cantonEvents = snapshot.events.filter(
    (event) =>
      placeKey(event.province) === placeKey(alert.province) && placeKey(event.canton) === placeKey(alert.canton)
  );
  const familiesAffected = cantonEvents.reduce((total, event) => total + event.families, 0) || undefined;
  const homesAffected = cantonEvents.reduce((total, event) => total + event.homesAffected, 0) || undefined;
  const sheltered =
    snapshot.shelters
      .filter(
        (shelter) =>
          placeKey(shelter.province) === placeKey(alert.province) &&
          `${placeKey(shelter.place)} `.startsWith(`${placeKey(alert.canton)} `)
      )
      .reduce((total, shelter) => total + shelter.people, 0) || undefined;

  const kindsEs = alert.kinds.join(", ").toLowerCase();
  const deathsEs =
    alert.deaths === 1 ? " y 1 persona fallecida" : alert.deaths > 1 ? ` y ${alert.deaths} personas fallecidas` : "";
  const deathsEn = alert.deaths === 1 ? " and 1 death" : alert.deaths > 1 ? ` and ${alert.deaths} deaths` : "";

  const headlineEs =
    affectedCount > 0
      ? `Emergencia por lluvias en ${alert.canton}: ${formattedEs} personas afectadas${deathsEs} según el informe oficial.`
      : `Emergencia por lluvias en ${alert.canton}: ${alert.deaths} ${alert.deaths === 1 ? "persona fallecida" : "personas fallecidas"} según el informe oficial.`;
  const headlineEn =
    affectedCount > 0
      ? `Rain emergency in ${alert.canton}: ${formattedEn} people affected${deathsEn} according to the official report.`
      : `Rain emergency in ${alert.canton}: ${alert.deaths} ${alert.deaths === 1 ? "death" : "deaths"} according to the official report.`;

  const summaryEs = `El informe de situación n.º ${snapshot.report.number} de la SNGR registra ${kindsEs} en ${alert.canton} (${alert.province}) con último evento el ${alert.date}. Todavía estamos buscando un contacto de confianza en la zona para confirmar necesidades puntuales.`;
  const summaryEn = `SNGR Situation Report No. ${snapshot.report.number} records rain-related events in ${alert.canton} (${alert.province}), most recently on ${alert.date}. We are still looking for a trusted local contact there to confirm specific needs.`;

  const hashtags = [...new Set([toHashtag(alert.canton), toHashtag(alert.province)].filter(Boolean))];

  return {
    id,
    published: true,
    order,
    lat: alert.lat!,
    lng: alert.lng!,
    severity: alertSeverity(alert),
    event_date: alert.date,
    latest_event_on: alert.date,
    people_affected: affectedCount || undefined,
    families_affected: familiesAffected,
    homes_affected: homesAffected,
    sheltered,
    deaths: alert.deaths || undefined,
    figures_as_of: snapshot.report.publishedOn,
    field_contact: false,
    hashtags,
    image: "",
    image_credit: "",
    updated_on: snapshot.report.publishedOn,
    name_es: alert.canton,
    name_en: alert.canton,
    region_es: alert.province,
    region_en: `${alert.province} province`,
    headline_es: headlineEs,
    headline_en: headlineEn,
    summary_es: summaryEs,
    summary_en: summaryEn,
    story_es: "",
    story_en: "",
    figures_note_es: "",
    figures_note_en: "",
    image_alt_es: "",
    image_alt_en: "",
    official_province: alert.province,
    official_cantons: [alert.canton],
    official_figures: "canton"
  };
}

export function syncPlacesFromSnapshot(
  snapshot: SitrepSnapshot,
  existingPlaces: Place[],
  coordinates: CantonCoordinates
): { places: Place[]; created: Place[] } {
  const updatedPlaces = existingPlaces.map((existingPlace) => {
    const refreshed = withOfficialPlaceFigures(existingPlace, snapshot);
    const latest = latestEventDate(refreshed, snapshot);
    const latestChanged = Boolean(latest && latest !== refreshed.latest_event_on && latest !== refreshed.event_date);
    const figuresChanged = refreshed.figures_as_of !== existingPlace.figures_as_of;
    if (!figuresChanged && !latestChanged) {
      return existingPlace;
    }
    return {
      ...refreshed,
      ...(latestChanged ? { latest_event_on: latest } : {}),
      updated_on: snapshot.report.publishedOn
    };
  });

  const alerts = findOfficialAlerts(snapshot, updatedPlaces, coordinates);
  const takenIds = new Set(updatedPlaces.map((item) => item.id));
  let nextOrder = updatedPlaces.reduce((highest, item) => Math.max(highest, item.order ?? 0), 0);
  const created: Place[] = [];

  for (const alert of alerts) {
    if (alert.lat === undefined || alert.lng === undefined) {
      continue;
    }
    nextOrder += 1;
    const id = uniquePlaceId(alert, takenIds);
    takenIds.add(id);
    created.push(buildPlaceFromAlert(alert, snapshot, id, nextOrder));
  }

  return {
    places: [...updatedPlaces, ...created],
    created
  };
}

const DEFAULT_NEEDS_TEMPLATE: readonly {
  suffix: string;
  category: Need["category"];
  urgency: Need["urgency"];
  item_es: string;
  item_en: string;
}[] = [
  {
    suffix: "water",
    category: "water",
    urgency: "critical",
    item_es: "Agua segura para beber",
    item_en: "Safe drinking water"
  },
  {
    suffix: "hygiene",
    category: "hygiene",
    urgency: "high",
    item_es: "Artículos de aseo (jabón, champú, toallas sanitarias)",
    item_en: "Hygiene items (soap, shampoo, sanitary pads)"
  },
  {
    suffix: "baby",
    category: "baby",
    urgency: "high",
    item_es: "Pañales y pañitos húmedos",
    item_en: "Nappies and wet wipes"
  },
  {
    suffix: "food",
    category: "food",
    urgency: "high",
    item_es: "Alimentos no perecibles",
    item_en: "Non-perishable food"
  }
];

export function createDefaultNeeds(existingNeeds: Need[], places: Place[]): Need[] {
  const placesWithNeeds = new Set(existingNeeds.map((need) => need.location_id));
  const added: Need[] = [];

  for (const place of places) {
    if (placesWithNeeds.has(place.id)) {
      continue;
    }
    for (const template of DEFAULT_NEEDS_TEMPLATE) {
      added.push({
        id: `${place.id}-${template.suffix}`,
        location_id: place.id,
        category: template.category,
        urgency: template.urgency,
        status: "needed",
        updated_on: place.updated_on,
        item_es: template.item_es,
        item_en: template.item_en,
        note_es: "",
        note_en: "",
        reported_by_es:
          "Necesidades básicas iniciales en emergencias por lluvias (pendiente de confirmar con contacto local)",
        reported_by_en: "Initial baseline needs in rain emergencies (pending confirmation with a local contact)"
      });
    }
    placesWithNeeds.add(place.id);
  }

  return [...existingNeeds, ...added];
}
