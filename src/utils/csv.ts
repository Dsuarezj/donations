export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function csvToRecords(text: string): Record<string, string>[] {
  const [header, ...lines] = parseCsv(text);
  if (!header) {
    return [];
  }
  const columns = header.map((name) => name.trim());
  return lines.map((line) => {
    const record: Record<string, string> = {};
    columns.forEach((column, position) => {
      if (column && !column.startsWith("_")) {
        record[column] = (line[position] ?? "").trim();
      }
    });
    return record;
  });
}

export function toCsv(records: Record<string, unknown>[], columns: string[]): string {
  const toCell = (value: unknown) => {
    const cell = Array.isArray(value) ? value.join(", ") : value === undefined || value === null ? "" : String(value);
    return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
  };
  return [
    columns.join(","),
    ...records.map((record) => columns.map((column) => toCell(record[column])).join(","))
  ].join("\n");
}
