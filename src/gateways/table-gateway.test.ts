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
  it("reads the local JSON table by default", async () => {
    const rows = await readTable("campaign", {});
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "main" });
  });

  it("reads a spreadsheet tab by name and skips rows without id", async () => {
    const { fetcher, calls } = fakeFetch('id,item_es,_notas\nsv-soap,"Jabón, champú",ok\n,,\n');
    expect(await readTable("needs", sheets, fetcher)).toEqual([{ id: "sv-soap", item_es: "Jabón, champú" }]);
    expect(calls).toEqual([sheetTableUrl("sheet-123", "needs")]);
    expect(calls[0]).toContain("sheet=needs");
  });

  it("explains how to share the spreadsheet when Google answers with a login page", async () => {
    const { fetcher } = fakeFetch("<html>Sign in</html>", { contentType: "text/html" });
    await expect(readTable("needs", sheets, fetcher)).rejects.toThrow(/Anyone with the link/);
  });

  it("fails when the tab has no id column, which is what a wrong tab name looks like", async () => {
    const { fetcher } = fakeFetch("nombre,valor\na,1\n");
    await expect(readTable("needs", sheets, fetcher)).rejects.toThrow(/"id" column/);
  });

  it("requires the spreadsheet id", async () => {
    await expect(readTable("needs", { DATA_SOURCE: "sheets" })).rejects.toThrow(/SHEETS_ID/);
  });
});
