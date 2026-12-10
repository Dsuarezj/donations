import type { Row } from "@content/tables";
import type { OfficialAlert } from "@services/official";

export interface MapAlert extends OfficialAlert {
  summary: string;
  latest: string;
}

export interface PlaceWithNeeds {
  place: Row<"locations">;
  needs: Row<"needs">[];
}
