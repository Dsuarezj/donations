const API = "https://commons.wikimedia.org/w/api.php";
const USER_AGENT = "ayuda-que-llega/0.1 (volunteer relief website; licensed photos sync)";
const IMAGE_WIDTH = 2000;
const RESULTS = 20;

const REUSABLE_LICENSE = /^(cc0|public domain|attribution|cc by(-sa)? [\d.]+)$/i;
const ENGLISH_MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const SPANISH_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export interface CommonsImage {
  title: string;
  description: string;
  credit: string;
  license: string;
  licenseUrl?: string;
  takenOn?: string;
  pageUrl: string;
  imageUrl: string;
}

interface CommonsPage {
  title: string;
  imageinfo?: {
    thumburl?: string;
    url: string;
    descriptionurl: string;
    extmetadata?: Record<string, { value: string } | undefined>;
  }[];
}

export interface CommonsResponse {
  query?: { pages?: Record<string, CommonsPage> };
}

function plainText(html = ""): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isoDate(year: string, month: number, day: string): string {
  return `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function parseDate(text: string): string | undefined {
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  const english = text.match(/(\d{1,2}) ([a-z]+) (\d{4})/i);
  const englishMonth = english ? ENGLISH_MONTHS.indexOf(english[2].toLowerCase()) + 1 : 0;
  if (english && englishMonth > 0) {
    return isoDate(english[3], englishMonth, english[1]);
  }
  const spanish = text.match(/(\d{1,2}) de ([a-z]+) de (\d{4})/i);
  const spanishMonth = spanish ? SPANISH_MONTHS.indexOf(spanish[2].toLowerCase()) + 1 : 0;
  return spanish && spanishMonth > 0 ? isoDate(spanish[3], spanishMonth, spanish[1]) : undefined;
}

function toImage(page: CommonsPage): CommonsImage | undefined {
  const [info] = page.imageinfo ?? [];
  const metadata = info?.extmetadata ?? {};
  const license = plainText(metadata.LicenseShortName?.value);
  if (!info || !REUSABLE_LICENSE.test(license)) {
    return undefined;
  }
  return {
    title: page.title.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, ""),
    description: plainText(metadata.ImageDescription?.value),
    credit: plainText(metadata.Artist?.value),
    license,
    licenseUrl: plainText(metadata.LicenseUrl?.value) || undefined,
    takenOn: parseDate(plainText(metadata.DateTimeOriginal?.value)),
    pageUrl: info.descriptionurl,
    imageUrl: info.thumburl ?? info.url
  };
}

export function parseCommonsImages(response: CommonsResponse): CommonsImage[] {
  return Object.values(response.query?.pages ?? {}).flatMap((page) => toImage(page) ?? []);
}

export async function searchCommonsImages(query: string): Promise<CommonsImage[]> {
  const parameters = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: String(RESULTS),
    gsrsort: "create_timestamp_desc",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: String(IMAGE_WIDTH),
    iiextmetadatafilter: "DateTimeOriginal|LicenseShortName|LicenseUrl|Artist|ImageDescription"
  });
  const response = await fetch(`${API}?${parameters}`, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from Wikimedia Commons`);
  }
  return parseCommonsImages(await response.json());
}
