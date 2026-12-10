import type { Row } from "@content/tables";

type Severity = Row<"locations">["severity"];

export const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, moderate: 2 };

export function placesWithSeverity(places: Row<"locations">[], severities: readonly Severity[]): Row<"locations">[] {
  return places.filter((place) => severities.includes(place.severity));
}

export function mostSevere(places: Row<"locations">[], limit: number): Row<"locations">[] {
  return [...places].sort((first, second) => SEVERITY_ORDER[first.severity] - SEVERITY_ORDER[second.severity]).slice(0, limit);
}

export const URGENCY_ORDER: Record<Row<"needs">["urgency"], number> = { critical: 0, high: 1, medium: 2 };

export function openNeeds(needs: Row<"needs">[], locationId?: string): Row<"needs">[] {
  return needs
    .filter((need) => need.status !== "covered" && (!locationId || need.location_id === locationId))
    .sort((first, second) => URGENCY_ORDER[first.urgency] - URGENCY_ORDER[second.urgency]);
}
