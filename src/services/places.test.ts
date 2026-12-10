import { describe, expect, it } from "vitest";
import type { Row } from "@content/tables";
import { mostSevere, placesWithSeverity } from "./places";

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

describe("mostSevere", () => {
  it("should put the most critical places first and keep the given order within each severity", () => {
    const list = [place("chone", "moderate"), place("babahoyo", "high"), place("san-vicente", "critical"), place("milagro", "high"), place("santa-cruz", "critical")];
    expect(mostSevere(list, 4).map((match) => match.id)).toEqual(["san-vicente", "santa-cruz", "babahoyo", "milagro"]);
  });

  it("should return at most the limit and never change the original list", () => {
    const list = [place("chone", "moderate"), place("san-vicente", "critical")];
    expect(mostSevere(list, 1).map((match) => match.id)).toEqual(["san-vicente"]);
    expect(list.map((match) => match.id)).toEqual(["chone", "san-vicente"]);
  });
});