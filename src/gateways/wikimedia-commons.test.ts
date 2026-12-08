import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type CommonsResponse, parseCommonsImages } from "./wikimedia-commons";

const response: CommonsResponse = JSON.parse(readFileSync("tests/fixtures/commons-babahoyo.json", "utf8"));

describe("parseCommonsImages", () => {
  const images = parseCommonsImages(response);

  it("should read the title, credit, licence, date and links of each image", () => {
    expect(images.find((image) => image.title.includes("Copernicus 2026-11-19"))).toMatchObject({
      title: "Heavy rainfall triggers floods across western Ecuador (Copernicus 2026-11-19)",
      credit: "European Union, Copernicus Sentinel-2 imagery",
      license: "Attribution",
      takenOn: "2026-11-14",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Heavy_rainfall_triggers_floods_across_western_Ecuador_(Copernicus_2026-11-19).webp",
      imageUrl: expect.stringMatching(/^https:\/\/thumb\.wikimedia\.org\//),
      description: expect.stringContaining("extensive flooding around the city of Babahoyo")
    });
  });

  it("should read dates written in Spanish", () => {
    expect(images.find((image) => image.title === "HINCHA DE MI BARRIO, EN BABAHOYO. BABAHOYO, 18-02-2022 (cropped)")?.takenOn).toBe("2022-02-18");
  });

  it("should leave out images whose licence does not allow reuse in a campaign", () => {
    const [page] = Object.values(response.query?.pages ?? {});
    const restricted = structuredClone(page);
    const [info] = restricted.imageinfo ?? [];
    info.extmetadata = { ...info.extmetadata, LicenseShortName: { value: "CC BY-NC 4.0" } };
    expect(parseCommonsImages({ query: { pages: { restricted } } })).toEqual([]);
  });

  it("should return no images when the search finds nothing", () => {
    expect(parseCommonsImages({})).toEqual([]);
  });
});
