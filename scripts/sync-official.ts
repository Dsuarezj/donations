import { readFile, writeFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";
import { tables } from "../src/content/tables.ts";
import {
  findSnapshotProblems,
  parseSitrep,
  placeKey,
  rankReportCandidates,
  type SitrepSnapshot
} from "../src/gateways/sngr-sitrep.ts";
import {
  type CantonCoordinates,
  createDefaultNeeds,
  mergeSnapshots,
  syncPlacesFromSnapshot
} from "../src/services/official.ts";

const MEDIA_API =
  "https://www.gestionderiesgos.gob.ec/wp-json/wp/v2/media?search=SitRep_No&per_page=100&orderby=date&order=desc&_fields=title,source_url";
const GEOCODER = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ec&q=";
const USER_AGENT = "ayuda-que-llega/0.1 (volunteer relief website; official figures sync)";
const SNAPSHOT_FILE = new URL("../src/data/official/sitrep.json", import.meta.url);
const CANTONS_FILE = new URL("../src/data/official/cantons.json", import.meta.url);
const LOCATIONS_FILE = new URL("../src/data/locations.json", import.meta.url);
const NEEDS_FILE = new URL("../src/data/needs.json", import.meta.url);
const MAX_ATTEMPTS = 4;
const GEOCODER_PAUSE_MS = 1100;

const strict = process.argv.includes("--strict");

async function readJson<Value>(file: URL, fallback: Value): Promise<Value> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response;
}

async function readReport(url: string): Promise<SitrepSnapshot> {
  const pdf = await getDocumentProxy(new Uint8Array(await (await fetchOk(url)).arrayBuffer()));
  const { text } = await extractText(pdf, { mergePages: false });
  return parseSitrep(text.join("\n"), url);
}

async function findLatestSnapshot(): Promise<SitrepSnapshot> {
  const media: { title: { rendered: string }; source_url: string }[] = await (await fetchOk(MEDIA_API)).json();
  const candidates = rankReportCandidates(media.map((item) => ({ title: item.title.rendered, url: item.source_url })));
  for (const candidate of candidates.slice(0, MAX_ATTEMPTS)) {
    const snapshot = await readReport(candidate.url);
    const problems = findSnapshotProblems(snapshot);
    if (problems.length === 0) {
      return snapshot;
    }
    console.warn(`Skipping report ${candidate.number}: ${problems.join("; ")}`);
  }
  throw new Error("No valid national report found among the latest SNGR documents.");
}

async function locateCantons(snapshot: SitrepSnapshot): Promise<CantonCoordinates> {
  const coordinates = await readJson<CantonCoordinates>(CANTONS_FILE, {});
  const missing = new Map<string, string>();
  for (const event of snapshot.events) {
    const key = `${placeKey(event.province)}/${placeKey(event.canton)}`;
    if (!coordinates[key]) {
      missing.set(key, `${event.canton}, ${event.province}, Ecuador`);
    }
  }
  for (const [key, query] of missing) {
    try {
      const [match] = await (await fetchOk(GEOCODER + encodeURIComponent(query))).json();
      if (match) {
        coordinates[key] = { lat: Number(Number(match.lat).toFixed(4)), lng: Number(Number(match.lon).toFixed(4)) };
      } else {
        console.warn(`No coordinates found for ${query}`);
      }
    } catch (error) {
      console.warn(`Could not locate ${query}: ${error}`);
    }
    await new Promise((resolve) => setTimeout(resolve, GEOCODER_PAUSE_MS));
  }
  const sorted = Object.fromEntries(
    Object.entries(coordinates).sort(([first], [second]) => first.localeCompare(second))
  );
  await writeFile(CANTONS_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
  return sorted;
}

async function syncCampaignTables(snapshot: SitrepSnapshot, coordinates: CantonCoordinates) {
  const rawPlaces = await readJson<unknown[]>(LOCATIONS_FILE, []);
  const rawNeeds = await readJson<unknown[]>(NEEDS_FILE, []);
  const places = rawPlaces.map((row) => tables.locations.parse(row));
  const needs = rawNeeds.map((row) => tables.needs.parse(row));

  const { places: syncedPlaces, created } = syncPlacesFromSnapshot(snapshot, places, coordinates);
  const syncedNeeds = createDefaultNeeds(needs, syncedPlaces);

  await writeFile(LOCATIONS_FILE, `${JSON.stringify(syncedPlaces, null, 2)}\n`);
  await writeFile(NEEDS_FILE, `${JSON.stringify(syncedNeeds, null, 2)}\n`);
  if (created.length > 0) {
    console.log(`Created ${created.length} new places: ${created.map((place) => place.id).join(", ")}.`);
  }
}

try {
  const current = await readJson<SitrepSnapshot | null>(SNAPSHOT_FILE, null);
  const latest = await findLatestSnapshot();
  if (current && latest.report.publishedAt < current.report.publishedAt) {
    console.log(`Keeping report ${current.report.number}: the latest one found (${latest.report.number}) is older.`);
  } else {
    const merged = mergeSnapshots(current, latest);
    await writeFile(SNAPSHOT_FILE, `${JSON.stringify(merged, null, 2)}\n`);
    const coordinates = await locateCantons(merged);
    await syncCampaignTables(merged, coordinates);
    console.log(`Official figures updated from report ${merged.report.number} (${merged.report.publishedAt}).`);
  }
} catch (error) {
  console.error(`Official figures were not updated: ${error}`);
  process.exitCode = strict ? 1 : 0;
}
