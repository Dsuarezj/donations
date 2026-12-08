import { z } from "astro/zod";
import { fallbackLang, languages } from "../i18n/config";

export const localized = z
  .partialRecord(z.enum(languages), z.string())
  .refine((value) => Boolean(value[fallbackLang]), { message: `Missing "${fallbackLang}" text` });

export const link = z.union([
  z.object({ donate: z.enum(["monthly", "once"]) }).strict(),
  z.object({ page: z.string(), anchor: z.string().optional() }).strict(),
  z.object({ place: z.string() }).strict(),
  z.object({ anchor: z.string() }).strict(),
  z.object({ url: z.url() }).strict()
]);

export const action = z.object({ label: localized, to: link });

export const themes = ["paper", "sand", "ink", "ocean"] as const;

export const moduleBase = z.object({
  anchor: z.string().optional(),
  theme: z.enum(themes).default("paper")
});

export type Link = z.infer<typeof link>;
export type Action = z.infer<typeof action>;
