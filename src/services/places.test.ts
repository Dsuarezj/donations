import { describe, expect, it } from "vitest";
import type { Row } from "@content/tables";
import { placesWithSeverity } from "./places";

function place(id: string, severity: Row<"locations">["severity"]): Row<"locations"> {
  return { id, severity } as Row<"locations">;
}

describe("placesWithSeverity", () => {
  const places = [place("san-vicente", "critical"), place("babahoyo", "high"), place("chone", "moderate")];

  it("should keep only the places whose severity is listed", () => {
    expect(placesWithSeverity(places, ["critical", "high"]).map((match) => match.id)).toEqual(["san-vicente", "babahoyo"]);
  });

  it("should keep every place when all severities are listed", () => {
    expect(placesWithSeverity(places, ["critical", "high", "moderate"])).toEqual(places);
  });
});
