import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findSnapshotProblems, parseSitrep, rankReportCandidates } from "./sngr-sitrep";

const text = readFileSync("tests/fixtures/sngr-sitrep-129.txt", "utf8");
const snapshot = parseSitrep(text, "https://example.org/sitrep.pdf");

describe("parseSitrep", () => {
  it("reads the report number and publication date", () => {
    expect(snapshot.report).toMatchObject({ number: 129, publishedOn: "2026-12-06", publishedAt: "2026-12-06T19:00" });
  });

  it("reads national totals from the summary and the total row", () => {
    expect(snapshot.national).toMatchObject({
      events: 2767,
      deaths: 46,
      impacted: 178979,
      affected: 105089,
      displaced: 73890,
      homesAffected: 51064,
      homesDestroyed: 204,
      provinces: 24,
      cantons: 185,
      parishes: 661,
      shelters: 23,
      shelteredFamilies: 454,
      shelteredPeople: 1493
    });
  });

  it("reads every province row, including names split across two lines", () => {
    expect(snapshot.provinces).toHaveLength(24);
    expect(snapshot.provinces.find((province) => province.name === "Galápagos")).toMatchObject({
      impacted: 7979,
      displaced: 7193,
      familiesAffected: 361,
      familiesDisplaced: 3702,
      homesAffected: 3236
    });
    expect(snapshot.provinces.find((province) => province.name === "Zamora Chinchipe")?.impacted).toBe(107);
    expect(snapshot.provinces.find((province) => province.name === "Santo Domingo de los Tsáchilas")?.deaths).toBe(5);
  });

  it("reads canton events with comma-grouped figures", () => {
    const sanVicente = snapshot.events.find((event) => event.canton === "San Vicente" && event.date === "2026-12-05");
    expect(sanVicente).toMatchObject({
      province: "Manabí",
      kind: "Inundación",
      affected: 7970,
      displaced: 1332,
      families: 2576,
      homesAffected: 6725,
      homesDestroyed: 60,
      deaths: 4,
      missing: 1
    });
    expect(snapshot.events).toHaveLength(49);
  });

  it("keeps initial estimates apart from confirmed figures", () => {
    const esmeraldas = snapshot.events.find((event) => event.canton === "Esmeraldas" && event.estimated > 0);
    expect(esmeraldas).toMatchObject({ affected: 100, estimated: 5211 });
  });

  it("reads open shelters with their province", () => {
    expect(snapshot.shelters).toContainEqual({
      province: "Manabí",
      place: "San Vicente San Vicente",
      openedOn: "2026-12-05",
      families: 160,
      people: 640
    });
    expect(snapshot.shelters.reduce((people, shelter) => people + shelter.people, 0)).toBe(1493);
  });

  it("should parse scope totals when the report uses han afectado a", () => {
    const revisedText = text.replace(
      /afectando a 24 provincias, 185 cantones y 661\s+parroquias/,
      "que han afectado a 24 provincias, 189 cantones y 681 parroquias"
    );
    expect(parseSitrep(revisedText, "https://example.org/sitrep-134.pdf").national).toMatchObject({
      provinces: 24,
      cantons: 189,
      parishes: 681
    });
  });

  it("passes validation", () => {
    expect(findSnapshotProblems(snapshot)).toEqual([]);
  });
});

describe("parseSitrep with the layout introduced in report 137", () => {
  const latestSnapshot = parseSitrep(
    readFileSync("tests/fixtures/sngr-sitrep-140.txt", "utf8"),
    "https://example.org/sitrep-140.pdf"
  );

  it("should read national totals when the total row has an extra column and a new label", () => {
    expect(latestSnapshot.national).toMatchObject({
      events: 3030,
      deaths: 60,
      impacted: 225132,
      affected: 112051,
      displaced: 113081,
      homesAffected: 61056,
      homesDestroyed: 281,
      provinces: 24,
      cantons: 190,
      shelters: 26,
      shelteredFamilies: 505,
      shelteredPeople: 1640
    });
  });

  it("should read every province row when the table has an extra column", () => {
    expect(latestSnapshot.provinces).toHaveLength(24);
    expect(latestSnapshot.provinces.find((province) => province.name === "Manabí")).toMatchObject({
      events: 308,
      deaths: 11,
      impacted: 27572,
      homesDestroyed: 137
    });
    expect(latestSnapshot.provinces.find((province) => province.name === "Zamora Chinchipe")?.impacted).toBe(114);
  });

  it("should read canton events when the bullet is on its own line", () => {
    const sanVicente = latestSnapshot.events.find(
      (event) => event.canton === "San Vicente" && event.date === "2026-12-05"
    );
    expect(sanVicente).toMatchObject({
      province: "Manabí",
      kind: "Inundación",
      affected: 4364,
      displaced: 4938,
      families: 3445,
      homesAffected: 6725,
      homesDestroyed: 60,
      deaths: 6,
      missing: 1
    });
    expect(latestSnapshot.events).toHaveLength(15);
  });

  it("should read open shelters when their totals row starts with Total", () => {
    expect(latestSnapshot.shelters).toHaveLength(26);
    expect(latestSnapshot.shelters.reduce((people, shelter) => people + shelter.people, 0)).toBe(1640);
  });

  it("should pass validation", () => {
    expect(findSnapshotProblems(latestSnapshot)).toEqual([]);
  });
});

describe("findSnapshotProblems", () => {
  it("rejects a document that is not a national report", () => {
    expect(findSnapshotProblems(parseSitrep("Informe provincial sin tabla", "")).length).toBeGreaterThan(0);
  });
});

describe("rankReportCandidates", () => {
  it("prefers the highest report number and ignores provincial reports", () => {
    const ranked = rankReportCandidates([
      { title: "SitRep_No_31_Lluvias_Manabi_29082026_al_07122026_21h43", url: "manabi" },
      { title: "SitRep_No_18_Lluvias_29082026_al_07122026_10h54", url: "unnamed-province" },
      { title: "SitRep_No_129_Lluvias_29082026_al_06122026_19h00", url: "national-129" },
      { title: "SitRep_No_130_Lluvias_29082026_al_07122026_19h00", url: "national-130" }
    ]);
    expect(ranked.map((candidate) => candidate.url)).toEqual(["national-130", "national-129", "unnamed-province"]);
  });

  it("should accept national reports with revision suffixes and ignore infographics", () => {
    const ranked = rankReportCandidates([
      { title: "Infografia_SitRep_No_134_Lluvias_29082026_al_09122026_13h00 rv", url: "infografia-134" },
      { title: "SitRep_No_134_Lluvias_29082026_al_09122026_13h00 rv", url: "national-134-rv" },
      { title: "SitRep_No_132_Lluvias_29082026_al_08122026_14h00", url: "national-132" },
      { title: "SitRep_No_132_Lluvias_29082026_al_08122026_14h00 rv", url: "national-132-rv" },
      { title: "SitRep_No_130_Lluvias_29082026_al_07122026_11h00 rv (1)", url: "national-130-rv-1" },
      { title: "SitRep_No_119_Lluvias_29082026_al_01122026_15h00f", url: "national-119-f" }
    ]);
    expect(ranked.map((candidate) => candidate.url)).toEqual([
      "national-134-rv",
      "national-132-rv",
      "national-132",
      "national-130-rv-1",
      "national-119-f"
    ]);
  });
});
