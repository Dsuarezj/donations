import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { tables, type Row } from "../src/content/tables.ts";
import type { SitrepSnapshot } from "../src/gateways/sngr-sitrep.ts";
import { searchCommonsImages } from "../src/gateways/wikimedia-commons.ts";
import { latestEventDate } from "../src/services/official.ts";
import { placesWithSeverity } from "../src/services/places.ts";
import { HIGHLIGHT_SEVERITIES, selectEventImages } from "../src/services/social.ts";

const DATA_DIRECTORY = new URL("../src/data/", import.meta.url);
const PHOTOS_DIRECTORY = new URL("../src/assets/photos/", import.meta.url);
const SNAPSHOT_FILE = new URL("../src/data/official/sitrep.json", import.meta.url);
const USER_AGENT = "ayuda-que-llega/0.1 (volunteer relief website; licensed photos sync)";
const PHOTO_WIDTH = 2000;

type GalleryRow = Partial<Row<"gallery">>;

async function readTable<Value>(name: string): Promise<Value[]> {
  return JSON.parse(await readFile(new URL(`${name}.json`, DATA_DIRECTORY), "utf8"));
}

async function writeTable(name: string, rows: unknown[]) {
  await writeFile(new URL(`${name}.json`, DATA_DIRECTORY), `${JSON.stringify(rows, null, 2)}\n`);
}

function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

async function savePhoto(imageUrl: string, fileName: string) {
  const response = await fetch(imageUrl, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${imageUrl}`);
  }
  await sharp(Buffer.from(await response.arrayBuffer()))
    .resize({ width: PHOTO_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toFile(new URL(fileName, PHOTOS_DIRECTORY).pathname);
}

async function addPhotos(place: Row<"locations">, eventDate: string, gallery: GalleryRow[]) {
  const knownSources = new Set(gallery.map((row) => row.source_url));
  let added = 0;
  for (const canton of place.official_cantons) {
    const images = selectEventImages(await searchCommonsImages(`${canton} Ecuador`), eventDate).filter((image) => !knownSources.has(image.pageUrl));
    for (const image of images) {
      const id = `commons-${slug(image.title)}`;
      await savePhoto(image.imageUrl, `${id}.jpg`);
      gallery.push({
        id,
        published: false,
        featured: false,
        kind: "context",
        image: `${id}.jpg`,
        credit: image.credit,
        license: image.license,
        license_url: image.licenseUrl,
        source_url: image.pageUrl,
        location_id: place.id,
        date: image.takenOn,
        alt_en: image.title
      });
      knownSources.add(image.pageUrl);
      added += 1;
    }
  }
  return added;
}

const snapshot: SitrepSnapshot = JSON.parse(await readFile(SNAPSHOT_FILE, "utf8"));
const places = (await readTable<unknown>("locations")).map((row) => tables.locations.parse(row)).filter((place) => place.published);
const gallery = await readTable<GalleryRow>("gallery");

for (const place of placesWithSeverity(places, HIGHLIGHT_SEVERITIES)) {
  const eventDate = latestEventDate(place, snapshot);
  if (!eventDate) {
    continue;
  }
  try {
    console.log(`${place.id}: ${await addPhotos(place, eventDate, gallery)} new photos waiting for review`);
  } catch (error) {
    console.warn(`${place.id}: photo search failed: ${error}`);
  }
}

await writeTable("gallery", gallery);
