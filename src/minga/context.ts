import type { Lang } from "@i18n/config";
import type { Row } from "@content/tables";

export interface ModuleContext {
  lang: Lang;
  pageId: string;
  place?: Row<"locations">;
}
