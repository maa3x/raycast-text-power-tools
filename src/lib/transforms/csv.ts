export interface CsvRow {
  fields: string[];
  raw: string;
}

export function parseCsvRows(input: string): CsvRow[] {
  const records: CsvRow[] = [];
  let start = 0;
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < len && input[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      i += 1;
      continue;
    }

    if (ch === ",") {
      row.push(field);
      field = "";
      fieldStarted = false;
      i += 1;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      row.push(field);
      records.push({ fields: row, raw: input.slice(start, i) });
      row = [];
      field = "";
      fieldStarted = false;
      if (ch === "\r" && i + 1 < len && input[i + 1] === "\n") {
        i += 2;
      } else {
        i += 1;
      }
      start = i;
      continue;
    }

    field += ch;
    fieldStarted = true;
    i += 1;
  }

  if (inQuotes) {
    throw new Error("Invalid CSV: unclosed quoted field.");
  }

  if (fieldStarted || row.length > 0) {
    row.push(field);
    records.push({ fields: row, raw: input.slice(start, i) });
  }

  return records;
}

export function columnValues(rows: CsvRow[], column: number): string[] {
  if (column < 1) throw new Error("Column must be a positive integer.");
  return rows.map(({ fields }, index) => {
    if (column > fields.length) throw new Error("Missing column " + column + " in record " + (index + 1));
    return fields[column - 1];
  });
}

export function sortCsv(input: string, by: string, ascending: boolean, sensitive: boolean, locale?: string) {
  const rows = parseCsvRows(input);
  const header = rows.shift();
  if (!header) return "";
  const number = /^\d+$/.test(by) ? Number(by) : header.fields.indexOf(by) + 1;
  if (!number || number > header.fields.length) throw new Error("Unknown CSV column: " + by);
  if (!/^\d+$/.test(by) && header.fields.lastIndexOf(by) !== number - 1)
    throw new Error("Duplicate column name. Use a column number.");
  columnValues(rows, number);
  const collator = new Intl.Collator(locale, { sensitivity: sensitive ? "variant" : "base", numeric: true });
  rows.sort((a, b) => collator.compare(a.fields[number - 1], b.fields[number - 1]) * (ascending ? 1 : -1));
  return [header, ...rows].map((row) => row.raw).join("\n");
}
