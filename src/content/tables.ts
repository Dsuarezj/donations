import { z } from "astro/zod";
import { fallbackLang, languages } from "../i18n/config.ts";

const isBlank = (value: unknown) => value === undefined || value === null || String(value).trim() === "";

const text = z.preprocess((value) => (isBlank(value) ? undefined : String(value).trim()), z.string());
const optionalText = z.preprocess(
  (value) => (isBlank(value) ? undefined : String(value).trim()),
  z.string().optional()
);

function toNumber(value: unknown) {
  if (isBlank(value)) {
    return undefined;
  }
  return typeof value === "number" ? value : Number(String(value).replace(/\s/g, "").replace(",", "."));
}

const number = z.preprocess(toNumber, z.number());
const optionalNumber = z.preprocess(toNumber, z.number().optional());

const TRUE_WORDS = ["true", "1", "yes", "si", "sí", "x", "verdadero"];
const flag = z.preprocess(
  (value) =>
    typeof value === "boolean"
      ? value
      : TRUE_WORDS.includes(
          String(value ?? "")
            .trim()
            .toLowerCase()
        ),
  z.boolean()
);

const list = z.preprocess(
  (value) =>
    Array.isArray(value)
      ? value
      : String(value ?? "")
          .split(/[,|\n]/)
          .map((item) => item.trim())
          .filter(Boolean),
  z.array(z.string())
);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = z.preprocess(
  (value) => (isBlank(value) ? undefined : String(value).trim()),
  z.string().regex(ISO_DATE, "Use YYYY-MM-DD")
);
const optionalDate = z.preprocess(
  (value) => (isBlank(value) ? undefined : String(value).trim()),
  z.string().regex(ISO_DATE, "Use YYYY-MM-DD").optional()
);

function translated<Field extends string>(field: Field, required = true) {
  const columns: Record<string, typeof text | typeof optionalText> = {};
  for (const lang of languages) {
    columns[`${field}_${lang}`] = required && lang === fallbackLang ? text : optionalText;
  }
  return columns as Record<`${Field}_${(typeof languages)[number]}`, typeof optionalText>;
}

export const categories = ["hygiene", "baby", "health", "food", "water", "shelter", "clothing", "other"] as const;
export const severities = ["critical", "high", "moderate"] as const;
export const urgencies = ["critical", "high", "medium"] as const;

export const tables = {
  campaign: z.object({
    id: text,
    status: z.enum(["starting", "active", "paused", "closed"]),
    donate_url: text,
    donate_monthly_url: optionalText,
    donate_amount_param: optionalText,
    currency: text,
    raised: optionalNumber,
    donors: optionalNumber,
    monthly_donors: optionalNumber,
    goal: optionalNumber,
    ...translated("goal_title", false),
    started_on: date,
    updated_on: date,
    instagram_url: optionalText,
    contact_email: optionalText
  }),

  figures: z.object({
    id: text,
    value: number,
    approximate: flag,
    as_of: date,
    source_name: text,
    source_url: text,
    order: optionalNumber,
    official_key: optionalText,
    ...translated("label")
  }),

  locations: z.object({
    id: text,
    published: flag,
    order: optionalNumber,
    lat: number,
    lng: number,
    severity: z.enum(severities),
    event_date: optionalDate,
    latest_event_on: optionalDate,
    people_affected: optionalNumber,
    families_affected: optionalNumber,
    homes_affected: optionalNumber,
    sheltered: optionalNumber,
    deaths: optionalNumber,
    figures_as_of: optionalDate,
    field_contact: flag,
    official_province: optionalText,
    official_cantons: list,
    official_figures: z.preprocess(
      (value) => (isBlank(value) ? undefined : value),
      z.enum(["province", "canton"]).optional()
    ),
    hashtags: list,
    image: optionalText,
    image_credit: optionalText,
    updated_on: date,
    ...translated("name"),
    ...translated("region"),
    ...translated("headline"),
    ...translated("summary"),
    ...translated("story", false),
    ...translated("figures_note", false),
    ...translated("image_alt", false)
  }),

  sources: z.object({
    id: text,
    location_id: text,
    title: text,
    publisher: text,
    url: text,
    date: optionalDate
  }),

  needs: z.object({
    id: text,
    location_id: text,
    category: z.enum(categories),
    icon: optionalText,
    urgency: z.enum(urgencies),
    status: z.enum(["needed", "partial", "covered"]),
    updated_on: date,
    ...translated("item"),
    ...translated("note", false),
    ...translated("reported_by", false),
    estimate_id: optionalText
  }),

  estimates: z.object({
    id: text,
    amount: number,
    currency: text,
    category: z.enum(categories),
    ...translated("text")
  }),

  purchases: z.object({
    id: text,
    date: date,
    location_id: text,
    category: z.enum(categories),
    quantity: number,
    amount: number,
    currency: text,
    amount_eur: optionalNumber,
    status: z.enum(["purchased", "in_transit", "delivered"]),
    delivered_on: optionalDate,
    families_reached: optionalNumber,
    receipt_url: optionalText,
    photo: optionalText,
    ...translated("item"),
    ...translated("unit", false),
    ...translated("note", false)
  }),

  updates: z.object({
    id: text,
    date: date,
    kind: z.enum(["campaign", "purchase", "delivery", "field"]),
    location_id: optionalText,
    image: optionalText,
    ...translated("title"),
    ...translated("body")
  }),

  collection_points: z.object({
    id: text,
    verification: z.enum(["verified", "official", "pending"]),
    active: flag,
    name: text,
    city: text,
    province: text,
    address: optionalText,
    contact: optionalText,
    image: optionalText,
    source_url: optionalText,
    verified_on: optionalDate,
    location_id: optionalText,
    ...translated("hours", false),
    ...translated("accepts", false),
    ...translated("note", false)
  }),

  testimonials: z.object({
    id: text,
    published: flag,
    location_id: optionalText,
    author: optionalText,
    date: optionalDate,
    image: optionalText,
    ...translated("quote"),
    ...translated("role", false)
  }),

  gallery: z.object({
    id: text,
    published: flag,
    featured: flag,
    kind: z.enum(["context", "delivery"]),
    image: text,
    credit: text,
    license: optionalText,
    license_url: optionalText,
    source_url: optionalText,
    location_id: optionalText,
    date: optionalDate,
    ...translated("alt"),
    ...translated("caption", false)
  }),

  stream: z.object({
    id: text,
    published: flag,
    location_id: text,
    url: text,
    added_on: optionalDate,
    ...translated("caption", false)
  })
};

export type TableName = keyof typeof tables;
export type Row<Name extends TableName> = z.infer<(typeof tables)[Name]>;
