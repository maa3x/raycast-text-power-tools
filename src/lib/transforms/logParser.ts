import { ExecutionResult } from "../types";

export type LogInputFormat = "auto" | "jsonl" | "kv";
export type LogOutputFormat = "lines" | "table" | "json";
export type LogErrorMode = "skip" | "strict";

export interface ParseLogsOptions {
  format?: LogInputFormat;
  fields?: string;
  outputFormat?: LogOutputFormat;
  onError?: LogErrorMode;
}

const KV_KEY_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseJsonlLine(line: string): { record?: Record<string, unknown>; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return { error: `Invalid JSON (${detail})` };
  }
  if (!isPlainObject(parsed)) {
    return { error: "Expected a JSON object per line" };
  }
  return { record: parsed };
}

function parseKvLine(line: string): { record?: Record<string, unknown>; error?: string } {
  const record: Record<string, unknown> = {};
  let i = 0;
  const len = line.length;
  let pairCount = 0;

  while (i < len) {
    while (i < len && /\s/.test(line[i])) {
      i += 1;
    }
    if (i >= len) {
      break;
    }

    const eqIdx = line.indexOf("=", i);
    if (eqIdx === -1) {
      return { error: `Expected key=value pair near "${line.slice(i, i + 20)}"` };
    }

    const key = line.slice(i, eqIdx).trim();
    if (!KV_KEY_RE.test(key)) {
      return { error: `Invalid key "${key}"` };
    }

    i = eqIdx + 1;
    if (i >= len) {
      record[key] = "";
      pairCount += 1;
      break;
    }

    let value = "";
    const ch = line[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let closed = false;
      while (i < len) {
        const c = line[i];
        if (c === "\\") {
          if (i + 1 >= len) {
            return { error: `Unclosed escape sequence for key "${key}"` };
          }
          const next = line[i + 1];
          if (next === "n") {
            value += "\n";
          } else if (next === "t") {
            value += "\t";
          } else if (next === "r") {
            value += "\r";
          } else {
            value += next;
          }
          i += 2;
          continue;
        }
        if (c === quote) {
          closed = true;
          i += 1;
          break;
        }
        value += c;
        i += 1;
      }
      if (!closed) {
        return { error: `Unclosed quoted value for key "${key}"` };
      }
      if (i < len && !/\s/.test(line[i])) {
        return { error: `Unexpected character "${line[i]}" after quoted value for key "${key}"` };
      }
    } else {
      const start = i;
      while (i < len && !/\s/.test(line[i])) {
        i += 1;
      }
      value = line.slice(start, i);
    }

    record[key] = value;
    pairCount += 1;
  }

  if (pairCount === 0) {
    return { error: "No key=value pairs found" };
  }
  return { record };
}

function detectFormat(lines: string[]): "jsonl" | "kv" {
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") {
      continue;
    }
    if (trimmed.startsWith("{")) {
      return "jsonl";
    }
    return "kv";
  }
  return "jsonl";
}

function formatCellValue(value: unknown): string {
  if (value === undefined) {
    return "";
  }
  if (value === null) {
    return "null";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

function formatKvValue(raw: string): string {
  if (raw === "" || /[\s="']/.test(raw)) {
    return JSON.stringify(raw);
  }
  return raw;
}

function formatTable(records: Record<string, unknown>[], columns: string[]): string {
  if (columns.length === 0) {
    return "";
  }
  const escapeCell = (val: string) => val.replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|");
  const header = `| ${columns.map(escapeCell).join(" | ")} |`;
  const sep = `| ${columns.map(() => "---").join(" | ")} |`;
  const rows = records.map(
    (rec) => `| ${columns.map((col) => escapeCell(formatCellValue(rec[col]))).join(" | ")} |`,
  );
  return [header, sep, ...rows].join("\n");
}

export function parseLogs(input: string, options: ParseLogsOptions = {}): ExecutionResult {
  if (input.trim() === "") {
    return { output: "", message: "Empty input" };
  }

  const formatOpt = options.format ?? "auto";
  const outputFormat = options.outputFormat ?? "lines";
  const onError = options.onError ?? "skip";
  const requestedFields = (options.fields ?? "")
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);

  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  const resolvedFormat: "jsonl" | "kv" = formatOpt === "auto" ? detectFormat(lines) : formatOpt;

  const records: Record<string, unknown>[] = [];
  const errors: Array<{ lineNumber: number; message: string }> = [];
  const discoveredKeys = new Set<string>();

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (trimmed === "") {
      continue;
    }
    const lineNumber = i + 1;
    const result = resolvedFormat === "jsonl" ? parseJsonlLine(trimmed) : parseKvLine(trimmed);

    if (!result.record) {
      const errMsg = result.error ?? "Could not parse log line";
      if (onError === "strict") {
        throw new Error(`Invalid ${resolvedFormat.toUpperCase()} on line ${lineNumber}: ${errMsg}`);
      }
      errors.push({ lineNumber, message: errMsg });
      continue;
    }

    records.push(result.record);
    for (const key of Object.keys(result.record)) {
      discoveredKeys.add(key);
    }
  }

  const columns = requestedFields.length > 0 ? requestedFields : Array.from(discoveredKeys);
  const projected = records.map((rec) => {
    const obj: Record<string, unknown> = {};
    for (const col of columns) {
      if (hasOwn(rec, col)) {
        obj[col] = rec[col];
      }
    }
    return obj;
  });

  let output = "";
  if (outputFormat === "json") {
    output = JSON.stringify(projected, null, 2);
  } else if (outputFormat === "table") {
    output = formatTable(projected, columns);
  } else {
    output = projected
      .map((rec) => {
        if (columns.length === 1) {
          return formatCellValue(rec[columns[0]]);
        }
        return columns
          .filter((col) => hasOwn(rec, col))
          .map((col) => `${col}=${formatKvValue(formatCellValue(rec[col]))}`)
          .join(" ");
      })
      .join("\n");
  }

  const warning =
    errors.length > 0
      ? `Skipped ${errors.length} invalid line${errors.length === 1 ? "" : "s"} (${errors
          .map((e) => `line ${e.lineNumber}`)
          .join(", ")}).`
      : undefined;

  return {
    output,
    message: `Parsed ${records.length} ${resolvedFormat.toUpperCase()} record${records.length === 1 ? "" : "s"}`,
    warning,
  };
}
