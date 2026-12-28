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

export type CsvColumnOperation = "selectReorder" | "remove" | "rename";

export function serializeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeCsvRows(rows: string[][], lineEnding: "\n" | "\r\n" = "\n"): string {
  return rows.map((row) => row.map(serializeCsvField).join(",")).join(lineEnding);
}

function resolveColumnIndex(header: string[], rawSpec: string): number {
  const spec = rawSpec.trim();
  if (!spec) {
    throw new Error("Column specification cannot be empty.");
  }
  if (/^\d+$/.test(spec)) {
    const number = Number(spec);
    if (number < 1 || number > header.length) {
      throw new Error("Unknown CSV column: " + spec);
    }
    return number - 1;
  }
  const index = header.indexOf(spec);
  if (index === -1) {
    throw new Error("Unknown CSV column: " + spec);
  }
  if (header.lastIndexOf(spec) !== index) {
    throw new Error("Duplicate column name. Use a column number.");
  }
  return index;
}

function parseColumnSpecList(raw: string): string[] {
  if (!raw.trim()) {
    throw new Error("Column specification cannot be empty.");
  }
  const parsed = parseCsvRows(raw);
  const fields = parsed[0]?.fields.map((f) => f.trim()) ?? [];
  if (fields.length === 0 || fields.some((f) => f === "")) {
    throw new Error("Column specification cannot contain empty entries.");
  }
  return fields;
}

export function transformCsvColumns(input: string, operation: CsvColumnOperation, spec: string): string {
  const rows = parseCsvRows(input);
  if (rows.length === 0) {
    return "";
  }
  const header = rows[0].fields;

  if (operation === "selectReorder") {
    const targets = parseColumnSpecList(spec);
    const indices = targets.map((t) => resolveColumnIndex(header, t));
    const result = rows.map(({ fields }, rowIndex) =>
      indices.map((colIndex) => {
        if (colIndex >= fields.length) {
          throw new Error("Missing column " + (colIndex + 1) + " in record " + (rowIndex + 1));
        }
        return fields[colIndex];
      }),
    );
    return serializeCsvRows(result);
  }

  if (operation === "remove") {
    const targets = parseColumnSpecList(spec);
    const removeSet = new Set(targets.map((t) => resolveColumnIndex(header, t)));
    if (removeSet.size >= header.length) {
      throw new Error("Cannot remove all CSV columns.");
    }
    const result = rows.map(({ fields }) => fields.filter((_, index) => !removeSet.has(index)));
    return serializeCsvRows(result);
  }

  // rename
  const mappings = parseColumnSpecList(spec);
  const nextHeader = [...header];
  for (const mapping of mappings) {
    const eqIndex = mapping.indexOf("=");
    const sepIndex = eqIndex !== -1 ? eqIndex : mapping.indexOf(":");
    if (sepIndex === -1) {
      throw new Error(`Invalid rename mapping "${mapping}". Use old=new.`);
    }
    const oldSpec = mapping.slice(0, sepIndex).trim();
    const newName = mapping.slice(sepIndex + 1).trim();
    if (!newName) {
      throw new Error(`New column name cannot be empty in "${mapping}".`);
    }
    const colIndex = resolveColumnIndex(header, oldSpec);
    nextHeader[colIndex] = newName;
  }
  return serializeCsvRows([nextHeader, ...rows.slice(1).map((row) => row.fields)]);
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
