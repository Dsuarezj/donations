import { describe, expect, it } from "vitest";
import { csvToRecords, parseCsv, toCsv } from "./csv";

describe("parseCsv", () => {
  it("keeps commas, quotes and line breaks inside quoted cells", () => {
    const csv = 'id,text\r\n1,"Jabón, champú y ""repelente"""\r\n2,"dos\nlíneas"\r\n';
    expect(parseCsv(csv)).toEqual([
      ["id", "text"],
      ["1", 'Jabón, champú y "repelente"'],
      ["2", "dos\nlíneas"]
    ]);
  });
});

describe("csvToRecords", () => {
  it("maps rows to the header and ignores editor-only columns", () => {
    const csv = "\uFEFFid, name ,_notas\nsan-vicente, San Vicente ,revisar\n";
    expect(csvToRecords(csv)).toEqual([{ id: "san-vicente", name: "San Vicente" }]);
  });

  it("fills missing trailing cells with empty text", () => {
    expect(csvToRecords("id,a,b\n1,x")).toEqual([{ id: "1", a: "x", b: "" }]);
  });
});

describe("toCsv", () => {
  it("round-trips through the parser", () => {
    const records = [{ id: "a", text: 'con "comillas", comas', tags: ["uno", "dos"] }];
    expect(csvToRecords(toCsv(records, ["id", "text", "tags"]))).toEqual([
      { id: "a", text: 'con "comillas", comas', tags: "uno, dos" }
    ]);
  });
});
