import type { Row } from "@content/tables";
import type { Lang } from "@i18n/config";

export interface ModuleContext {
  lang: Lang;
  pageId: string;
  place?: Row<"locations">;
}
