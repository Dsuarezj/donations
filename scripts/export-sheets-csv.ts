import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tables } from "../src/content/tables.ts";
import { toCsv } from "../src/utils/csv.ts";

const DATA_DIRECTORY = new URL("../src/data/", import.meta.url);
const OUTPUT_DIRECTORY = new URL("../sheets-export/", import.meta.url);

await mkdir(OUTPUT_DIRECTORY, { recursive: true });

for (const [name, schema] of Object.entries(tables)) {
  const rows = JSON.parse(await readFile(new URL(`${name}.json`, DATA_DIRECTORY), "utf8"));
  await writeFile(new URL(`${name}.csv`, OUTPUT_DIRECTORY), `${toCsv(rows, Object.keys(schema.shape))}\n`);
  console.log(`${name}.csv: ${rows.length} rows`);
}

console.log("Import each CSV as a tab with the same name (without .csv) in one Google spreadsheet.");
