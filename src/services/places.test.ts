import { readFileSync } from "node:fs";
import type { Row } from "@content/tables";
import { describe, expect, it } from "vitest";
import { distinctNeeds, mostSevere, needIcon, placesWithSeverity } from "./places";

function place(id: string, severity: Row<"locations">["severity"]): Row<"locations"> {
  return { id, severity } as Row<"locations">;
}

describe("placesWithSeverity", () => {
  const places = [place("san-vicente", "critical"), place("babahoyo", "high"), place("chone", "moderate")];

  it("should keep only the places whose severity is listed", () => {
    expect(placesWithSeverity(places, ["critical", "high"]).map((match) => match.id)).toEqual([
      "san-vicente",
      "babahoyo"
    ]);
  });

  it("should keep every place when all severities are listed", () => {
    expect(placesWithSeverity(places, ["critical", "high", "moderate"])).toEqual(places);
  });
});

describe("mostSevere", () => {
  it("should put the most critical places first and keep the given order within each severity", () => {
    const list = [
      place("chone", "moderate"),
      place("babahoyo", "high"),
      place("san-vicente", "critical"),
      place("milagro", "high"),
      place("santa-cruz", "critical")
    ];
    expect(mostSevere(list, 4).map((match) => match.id)).toEqual(["san-vicente", "santa-cruz", "babahoyo", "milagro"]);
  });

  it("should return at most the limit and never change the original list", () => {
    const list = [place("chone", "moderate"), place("san-vicente", "critical")];
    expect(mostSevere(list, 1).map((match) => match.id)).toEqual(["san-vicente"]);
    expect(list.map((match) => match.id)).toEqual(["chone", "san-vicente"]);
  });
});

function need(
  id: string,
  item: string,
  category: Row<"needs">["category"],
  icon?: string,
  status: Row<"needs">["status"] = "needed"
): Row<"needs"> {
  return {
    id,
    location_id: "x",
    item_en: item,
    item_es: item,
    category,
    icon,
    urgency: "critical",
    status
  } as Row<"needs">;
}

describe("needIcon", () => {
  it("should use the need's own icon, or its category's when it has none", () => {
    expect(needIcon(need("a", "Medicines", "health", "pill"))).toBe("pill");
    expect(needIcon(need("b", "Food", "food"))).toBe("food");
  });
});

describe("distinctNeeds", () => {
  it("should list an item asked for in two places once, and skip covered needs", () => {
    const needs = [
      need("a", "Hygiene items", "hygiene"),
      need("b", "hygiene items ", "hygiene"),
      need("c", "Water", "water", undefined, "covered")
    ];
    expect(distinctNeeds(needs).map((match) => match.id)).toEqual(["a"]);
  });

  it("should give every open need in the data its own icon, drawn in the icon set", () => {
    const rows = JSON.parse(readFileSync("src/data/needs.json", "utf8")) as Row<"needs">[];
    const icons = distinctNeeds(rows).map(needIcon);
    const iconSet = readFileSync("src/components/Icon/Icon.astro", "utf8");
    expect(icons.filter((icon, index) => icons.indexOf(icon) !== index)).toEqual([]);
    for (const icon of icons) {
      expect(iconSet).toMatch(new RegExp(`\\n  "?${icon}"?: `));
    }
  });
});
