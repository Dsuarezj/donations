import { describe, expect, it } from "vitest";
import type { CommonsImage } from "@gateways/wikimedia-commons";
import { selectEventImages } from "@services/social";

function makeImage(overrides: Partial<CommonsImage> = {}): CommonsImage {
  return {
    title: "Flooding in Babahoyo",
    description: "Heavy rains and floods",
    imageUrl: "https://upload.wikimedia.org/example.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    credit: "Copernicus",
    license: "CC BY 4.0",
    takenOn: "2026-12-01",
    ...overrides
  };
}

describe("selectEventImages", () => {
  it("should keep flood photos taken within three weeks before the event", () => {
    const recent = makeImage({ takenOn: "2026-11-25" });
    const old = makeImage({ title: "Old flood", takenOn: "2024-01-01" });
    const unrelated = makeImage({ title: "Central park", description: "Sunny square", takenOn: "2026-12-01" });

    expect(selectEventImages([recent, old, unrelated], "2026-12-05")).toEqual([recent]);
  });

  it("should exclude photos without a capture date", () => {
    const undated = makeImage({ takenOn: undefined });

    expect(selectEventImages([undated], "2026-12-05")).toEqual([]);
  });
});
