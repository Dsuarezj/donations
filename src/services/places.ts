import type { Row } from "@content/tables";

type Severity = Row<"locations">["severity"];

export const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, moderate: 2 };

export function placesWithSeverity(places: Row<"locations">[], severities: readonly Severity[]): Row<"locations">[] {
  return places.filter((place) => severities.includes(place.severity));
}

export function mostSevere(places: Row<"locations">[], limit: number): Row<"locations">[] {
  return [...places]
    .sort((first, second) => SEVERITY_ORDER[first.severity] - SEVERITY_ORDER[second.severity])
    .slice(0, limit);
}

export function compareByImpact(first: Row<"locations">, second: Row<"locations">): number {
  return (
    SEVERITY_ORDER[first.severity] - SEVERITY_ORDER[second.severity] ||
    (second.people_affected ?? 0) - (first.people_affected ?? 0)
  );
}

export const URGENCY_ORDER: Record<Row<"needs">["urgency"], number> = { critical: 0, high: 1, medium: 2 };

export function openNeeds(needs: Row<"needs">[], locationId?: string): Row<"needs">[] {
  return needs
    .filter((need) => need.status !== "covered" && (!locationId || need.location_id === locationId))
    .sort((first, second) => URGENCY_ORDER[first.urgency] - URGENCY_ORDER[second.urgency]);
}

/** The icon drawn for a need: its own, or its category's when it has none. */
export function needIcon(need: Pick<Row<"needs">, "icon" | "category">): string {
  return need.icon ?? need.category;
}

/** Every open need across all places, once each: the same item (by its English name) asked for in two places counts once. */
export function distinctNeeds(needs: Row<"needs">[]): Row<"needs">[] {
  const itemKey = (need: Row<"needs">) => (need.item_en ?? "").trim().toLowerCase();
  return openNeeds(needs).filter(
    (need, index, list) => list.findIndex((other) => itemKey(other) === itemKey(need)) === index
  );
}
