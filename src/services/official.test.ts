import { readFileSync } from "node:fs";
import type { Row } from "@content/tables";
import { parseSitrep } from "@gateways/sngr-sitrep";
import { describe, expect, it } from "vitest";
import {
  createDefaultNeeds,
  findOfficialAlerts,
  latestEventDate,
  mergeSnapshots,
  rankProvinces,
  syncPlacesFromSnapshot,
  withOfficialFigure,
  withOfficialPlaceFigures
} from "./official";

const snapshot = parseSitrep(
  readFileSync("tests/fixtures/sngr-sitrep-129.txt", "utf8"),
  "https://example.org/sitrep-129.pdf"
);

function place(overrides: Partial<Row<"locations">>): Row<"locations"> {
  return {
    id: "place",
    published: true,
    lat: 0,
    lng: 0,
    severity: "critical",
    field_contact: false,
    official_cantons: [],
    hashtags: [],
    updated_on: "2026-12-01",
    figures_as_of: "2026-12-01",
    ...overrides
  } as Row<"locations">;
}

function figure(overrides: Partial<Row<"figures">>): Row<"figures"> {
  return {
    id: "people_affected",
    value: 100,
    approximate: true,
    as_of: "2026-12-01",
    source_name: "Manual",
    source_url: "https://example.org/manual",
    label_en: "people affected",
    ...overrides
  } as Row<"figures">;
}

describe("withOfficialFigure", () => {
  it("replaces an older manual figure with the official one and its source", () => {
    expect(withOfficialFigure(figure({ official_key: "impacted" }), snapshot)).toMatchObject({
      value: 178979,
      approximate: false,
      as_of: "2026-12-06",
      source_name: "SNGR, Informe de Situación n.º 129",
      source_url: "https://example.org/sitrep-129.pdf"
    });
  });

  it("keeps a manual figure that is newer than the report", () => {
    const manual = figure({ official_key: "impacted", value: 180026, as_of: "2026-12-07" });
    expect(withOfficialFigure(manual, snapshot)).toBe(manual);
  });

  it("leaves figures without an official key untouched", () => {
    const manual = figure({});
    expect(withOfficialFigure(manual, snapshot)).toBe(manual);
  });
});

describe("withOfficialPlaceFigures", () => {
  it("uses the province row when the place follows a province", () => {
    const galapagos = place({
      official_province: "Galápagos",
      official_cantons: ["Santa Cruz"],
      official_figures: "province"
    });
    expect(withOfficialPlaceFigures(galapagos, snapshot)).toMatchObject({
      people_affected: 7979,
      families_affected: 4063,
      homes_affected: 3236,
      sheltered: 196,
      figures_as_of: "2026-12-06"
    });
  });

  it("uses the largest event of the canton when the place follows a canton", () => {
    const sanVicente = place({
      official_province: "Manabí",
      official_cantons: ["San Vicente"],
      official_figures: "canton"
    });
    expect(withOfficialPlaceFigures(sanVicente, snapshot)).toMatchObject({
      people_affected: 9302,
      families_affected: 2576,
      homes_affected: 6725,
      sheltered: 640
    });
  });

  it("keeps manual figures when the place has no official link or they are newer", () => {
    const manual = place({ people_affected: 50 });
    const newer = place({
      official_province: "Guayas",
      official_figures: "province",
      figures_as_of: "2026-12-10",
      people_affected: 60000
    });
    expect(withOfficialPlaceFigures(manual, snapshot)).toBe(manual);
    expect(withOfficialPlaceFigures(newer, snapshot)).toBe(newer);
  });
});

describe("findOfficialAlerts", () => {
  const followed = [place({ official_province: "Manabí", official_cantons: ["San Vicente", "Chone"] })];
  const alerts = findOfficialAlerts(snapshot, followed, { "manabi/manta": { lat: -1.03, lng: -80.82 } });

  it("leaves out cantons that already have their own place", () => {
    expect(alerts.some((alert) => alert.canton === "San Vicente" || alert.canton === "Chone")).toBe(false);
  });

  it("groups the events of a canton and attaches its coordinates", () => {
    expect(alerts.find((alert) => alert.canton === "Manta")).toMatchObject({
      province: "Manabí",
      events: 3,
      people: 806,
      deaths: 1,
      lat: -1.03,
      lng: -80.82
    });
  });

  it("includes small events when someone died, and skips minor ones", () => {
    expect(alerts.find((alert) => alert.canton === "Santo Domingo")).toMatchObject({ deaths: 5 });
    expect(alerts.every((alert) => alert.people >= 300 || alert.estimated >= 300 || alert.deaths > 0)).toBe(true);
  });

  it("ignores events older than the alert window", () => {
    const old = { ...snapshot, report: { ...snapshot.report, publishedOn: "2027-03-01" } };
    expect(findOfficialAlerts(old, followed, {})).toEqual([]);
  });
});

describe("latestEventDate", () => {
  it("should return the date of the most recent official event in the place", () => {
    const babahoyo = place({ official_province: "Los Ríos", official_cantons: ["Babahoyo"], event_date: "2026-11-23" });
    expect(latestEventDate(babahoyo, snapshot)).toBe("2026-11-30");
  });

  it("should return the manual date when it is newer than the events in the report", () => {
    const santaCruz = place({
      official_province: "Galápagos",
      official_cantons: ["Santa Cruz"],
      event_date: "2026-10-30",
      latest_event_on: "2026-11-21"
    });
    expect(latestEventDate(santaCruz, snapshot)).toBe("2026-11-21");
  });

  it("should return undefined when the place has no known event", () => {
    expect(latestEventDate(place({}), snapshot)).toBeUndefined();
  });
});

describe("rankProvinces", () => {
  it("should list the affected provinces from the most to the least impacted", () => {
    const ranking = rankProvinces(snapshot);
    expect(ranking.slice(0, 3).map((province) => province.name)).toEqual(["Guayas", "Esmeraldas", "Los Ríos"]);
  });

  it("should leave out provinces without people impacted", () => {
    expect(rankProvinces(snapshot).every((province) => province.impacted > 0)).toBe(true);
  });
});

describe("mergeSnapshots", () => {
  it("should keep previous events when they are no longer in the incoming report and update matching ones", () => {
    const olderEvent = snapshot.events.find((event) => event.canton === "Manta");
    const sharedEvent = snapshot.events.find((event) => event.canton === "San Vicente");
    expect(olderEvent).toBeDefined();
    expect(sharedEvent).toBeDefined();

    const incoming = {
      ...snapshot,
      report: { ...snapshot.report, number: 134, publishedOn: "2026-12-09", publishedAt: "2026-12-09T12:50" },
      national: { ...snapshot.national, provinces: 0, cantons: 0, parishes: 0 },
      events: [{ ...sharedEvent!, affected: sharedEvent!.affected + 100 }]
    };

    const merged = mergeSnapshots(snapshot, incoming);

    expect(merged.report.number).toBe(134);
    expect(merged.national).toMatchObject({ provinces: 24, cantons: 185, parishes: 661 });
    expect(merged.events.some((event) => event.canton === "Manta")).toBe(true);
    expect(merged.events.find((event) => event.canton === "San Vicente")?.affected).toBe(sharedEvent!.affected + 100);
  });
});

describe("syncPlacesFromSnapshot", () => {
  it("should create published places for new official alerts with coordinates and preserve existing places", () => {
    const existing = [
      place({
        id: "san-vicente",
        name_es: "San Vicente",
        name_en: "San Vicente",
        headline_es: "Titular manual",
        headline_en: "Manual headline",
        summary_es: "Resumen manual",
        summary_en: "Manual summary",
        official_province: "Manabí",
        official_cantons: ["San Vicente"],
        official_figures: "canton"
      })
    ];
    const coordinates = {
      "manabi/manta": { lat: -1.03, lng: -80.82 },
      "santo domingo de los tsachilas/santo domingo": { lat: -0.25, lng: -79.17 }
    };

    const result = syncPlacesFromSnapshot(snapshot, existing, coordinates);

    const sanVicente = result.places.find((item) => item.id === "san-vicente");
    expect(sanVicente?.headline_es).toBe("Titular manual");
    expect(sanVicente?.people_affected).toBe(9302);

    const manta = result.places.find((item) => item.id === "manta");
    expect(manta).toMatchObject({
      published: true,
      field_contact: false,
      lat: -1.03,
      lng: -80.82,
      severity: "high",
      official_province: "Manabí",
      official_cantons: ["Manta"],
      official_figures: "canton",
      name_es: "Manta",
      name_en: "Manta"
    });
    expect(manta?.headline_es).toBeTruthy();
    expect(manta?.headline_en).toBeTruthy();
    expect(manta?.summary_es).toBeTruthy();
    expect(manta?.summary_en).toBeTruthy();

    const santoDomingo = result.places.find((item) => item.id === "santo-domingo");
    expect(santoDomingo?.severity).toBe("critical");
    expect(result.created.map((item) => item.id)).toEqual(["manta", "santo-domingo"]);
  });

  it("should skip creating a place when the official alert has no coordinates", () => {
    const result = syncPlacesFromSnapshot(snapshot, [], {});
    expect(result.created).toEqual([]);
    expect(result.places).toEqual([]);
  });
});

describe("createDefaultNeeds", () => {
  it("should add default bilingual needs for a new place and leave existing needs untouched", () => {
    const existingNeed = {
      id: "sv-soap",
      location_id: "san-vicente",
      category: "hygiene" as const,
      urgency: "critical" as const,
      status: "needed" as const,
      updated_on: "2026-12-07",
      item_es: "Jabón",
      item_en: "Soap",
      note_es: "",
      note_en: "",
      reported_by_es: "Contacto",
      reported_by_en: "Contact"
    };
    const newPlace = place({ id: "manta", updated_on: "2026-12-06" });
    const existingPlace = place({ id: "san-vicente", updated_on: "2026-12-06" });

    const needs = createDefaultNeeds([existingNeed], [existingPlace, newPlace]);

    expect(needs.filter((need) => need.location_id === "san-vicente")).toEqual([existingNeed]);
    const mantaNeeds = needs.filter((need) => need.location_id === "manta");
    expect(mantaNeeds.length).toBeGreaterThanOrEqual(3);
    expect(
      mantaNeeds.every((need) => Boolean(need.item_es && need.item_en && need.reported_by_es && need.reported_by_en))
    ).toBe(true);
  });
});
