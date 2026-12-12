import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tables } from "../src/content/tables.ts";
import { SHEET_TABLES } from "../src/gateways/table-gateway.ts";
import { toCsv } from "../src/utils/csv.ts";

const DATA_DIRECTORY = new URL("../src/data/", import.meta.url);
const OUTPUT_DIRECTORY = new URL("../sheets-export/", import.meta.url);

await mkdir(OUTPUT_DIRECTORY, { recursive: true });

for (const file of await readdir(OUTPUT_DIRECTORY)) {
  if (file.endsWith(".csv") && !SHEET_TABLES.has(file.replace(/\.csv$/, ""))) {
    await rm(new URL(file, OUTPUT_DIRECTORY));
  }
}

for (const name of SHEET_TABLES) {
  const schema = tables[name as keyof typeof tables];
  const rows = JSON.parse(await readFile(new URL(`${name}.json`, DATA_DIRECTORY), "utf8"));
  await writeFile(new URL(`${name}.csv`, OUTPUT_DIRECTORY), `${toCsv(rows, Object.keys(schema.shape))}\n`);
  console.log(`${name}.csv: ${rows.length} rows`);
}

console.log("Import each CSV as a tab with the same name (without .csv) in one Google spreadsheet.");
