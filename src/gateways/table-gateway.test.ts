import { describe, expect, it } from "vitest";
import { readTable, sheetTableUrl } from "./table-gateway";

function fakeFetch(body: string, init: { status?: number; contentType?: string } = {}) {
  const calls: string[] = [];
  const fetcher = (async (url: string) => {
    calls.push(url);
    return new Response(body, {
      status: init.status ?? 200,
      headers: { "content-type": init.contentType ?? "text/csv; charset=utf-8" }
    });
  }) as typeof fetch;
  return { fetcher, calls };
}

const sheets = { DATA_SOURCE: "sheets", SHEETS_ID: "sheet-123" };

describe("readTable", () => {
  it("should read the local JSON table by default", async () => {
    const rows = await readTable("campaign", {});
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "main" });
  });

  it("should read purchases and updates from Google Sheets when DATA_SOURCE is sheets", async () => {
    const { fetcher, calls } = fakeFetch('id,item_es,_notas\np1,"Toallas, cobijas",ok\n,,\n');
    expect(await readTable("purchases", sheets, fetcher)).toEqual([{ id: "p1", item_es: "Toallas, cobijas" }]);
    expect(calls).toEqual([sheetTableUrl("sheet-123", "purchases")]);
    expect(calls[0]).toContain("sheet=purchases");
  });

  it("should keep reading non-sheet tables from local JSON even when DATA_SOURCE is sheets", async () => {
    const { fetcher, calls } = fakeFetch("id,item_es\nunused,unused\n");
    const rows = await readTable("campaign", sheets, fetcher);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "main" });
    expect(calls).toEqual([]);
  });

  it("should explain how to share the spreadsheet when Google answers with a login page", async () => {
    const { fetcher } = fakeFetch("<html>Sign in</html>", { contentType: "text/html" });
    await expect(readTable("purchases", sheets, fetcher)).rejects.toThrow(/Anyone with the link/);
  });

  it("should fail when the tab has no id column", async () => {
    const { fetcher } = fakeFetch("nombre,valor\na,1\n");
    await expect(readTable("updates", sheets, fetcher)).rejects.toThrow(/"id" column/);
  });

  it("should require the spreadsheet id when reading a sheet table", async () => {
    await expect(readTable("purchases", { DATA_SOURCE: "sheets" })).rejects.toThrow(/SHEETS_ID/);
  });
});
