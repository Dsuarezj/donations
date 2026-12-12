import { readFile } from "node:fs/promises";
import path from "node:path";
import { csvToRecords } from "../utils/csv.ts";

export type TableRow = Record<string, unknown>;

export const DataSource = Object.freeze({
  LOCAL: "local",
  SHEETS: "sheets"
});

export const SHEET_TABLES = new Set(["purchases", "updates"]);

type Environment = Record<string, string | undefined>;

export function localTablePath(table: string): string {
  return path.join(process.cwd(), "src", "data", `${table}.json`);
}

export function sheetTableUrl(spreadsheetId: string, table: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(table)}`;
}

async function readLocalTable(table: string): Promise<TableRow[]> {
  const rows = JSON.parse(await readFile(localTablePath(table), "utf8"));
  if (!Array.isArray(rows)) {
    throw new Error(`src/data/${table}.json must contain a list of rows.`);
  }
  return rows;
}

async function readSheetTable(
  table: string,
  spreadsheetId: string | undefined,
  fetcher: typeof fetch
): Promise<TableRow[]> {
  if (!spreadsheetId) {
    throw new Error("DATA_SOURCE=sheets requires SHEETS_ID.");
  }
  const response = await fetcher(sheetTableUrl(spreadsheetId, table));
  const contentType = response.headers.get("content-type") ?? "";
  if (!response.ok || !contentType.includes("text/csv")) {
    throw new Error(
      `Could not read the "${table}" tab (HTTP ${response.status}). Share the spreadsheet as "Anyone with the link: Viewer".`
    );
  }
  const records = csvToRecords(await response.text());
  if (records.length > 0 && !("id" in records[0])) {
    throw new Error(
      `The "${table}" tab needs an "id" column in its first row. Check that the tab exists with that exact name.`
    );
  }
  return records.filter((record) => record.id !== "");
}

export function readTable(
  table: string,
  environment: Environment = process.env,
  fetcher: typeof fetch = fetch
): Promise<TableRow[]> {
  if (environment.DATA_SOURCE === DataSource.SHEETS && SHEET_TABLES.has(table)) {
    return readSheetTable(table, environment.SHEETS_ID, fetcher);
  }
  return readLocalTable(table);
}
