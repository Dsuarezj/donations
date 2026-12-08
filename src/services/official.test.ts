import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Row } from "@content/tables";
import { parseSitrep } from "@gateways/sngr-sitrep";
import { findOfficialAlerts, latestEventDate, rankProvinces, withOfficialFigure, withOfficialPlaceFigures } from "./official";

const snapshot = parseSitrep(readFileSync("tests/fixtures/sngr-sitrep-129.txt", "utf8"), "https://example.org/sitrep-129.pdf");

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
    const galapagos = place({ official_province: "Galápagos", official_cantons: ["Santa Cruz"], official_figures: "province" });
    expect(withOfficialPlaceFigures(galapagos, snapshot)).toMatchObject({
      people_affected: 7979,
      families_affected: 4063,
      homes_affected: 3236,
      sheltered: 196,
      figures_as_of: "2026-12-06"
    });
  });

  it("uses the largest event of the canton when the place follows a canton", () => {
    const sanVicente = place({ official_province: "Manabí", official_cantons: ["San Vicente"], official_figures: "canton" });
    expect(withOfficialPlaceFigures(sanVicente, snapshot)).toMatchObject({
      people_affected: 9302,
      families_affected: 2576,
      homes_affected: 6725,
      sheltered: 640
    });
  });

  it("keeps manual figures when the place has no official link or they are newer", () => {
    const manual = place({ people_affected: 50 });
    const newer = place({ official_province: "Guayas", official_figures: "province", figures_as_of: "2026-12-10", people_affected: 60000 });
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
    const santaCruz = place({ official_province: "Galápagos", official_cantons: ["Santa Cruz"], event_date: "2026-10-30", latest_event_on: "2026-11-21" });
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
