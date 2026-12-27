import { ExecutionResult } from "../types";

export type JsonTransformMode = "flatten" | "unflatten" | "jsonToCsv" | "csvToJson" | "jsonToTypeScript";

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ARRAY_INDEX_RE = /^(0|[1-9]\d*)$/;
const MAX_ARRAY_INDEX = 100_000;
const CANONICAL_NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function parseJsonInput(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON: ${detail}`);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSafeKey(key: string): boolean {
  return !UNSAFE_KEYS.has(key);
}

function isArrayIndexSegment(segment: string): boolean {
  if (!ARRAY_INDEX_RE.test(segment)) {
    return false;
  }
  const n = Number(segment);
  return Number.isInteger(n) && n >= 0 && n <= MAX_ARRAY_INDEX;
}

function setSafeProperty(target: Record<string, unknown> | unknown[], key: string | number, value: unknown): void {
  if (typeof key === "string" && !isSafeKey(key)) {
    throw new Error(`Unsafe key "${key}" is not allowed.`);
  }
  if (Array.isArray(target) && typeof key === "number") {
    target[key] = value;
  } else {
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
}

function hasOwn(target: object, key: string | number): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

function flattenJson(input: string): ExecutionResult {
  const parsed = parseJsonInput(input);

  if (parsed === null || typeof parsed !== "object") {
    return {
      output: JSON.stringify(parsed, null, 2),
      message: "Primitive JSON value unchanged",
    };
  }

  if (Array.isArray(parsed) && parsed.length === 0) {
    return {
      output: "[]",
      message: "Empty JSON array",
    };
  }

  if (isPlainObject(parsed) && Object.keys(parsed).length === 0) {
    return {
      output: "{}",
      message: "Empty JSON object",
    };
  }

  const out: Record<string, unknown> = {};

  function visit(value: unknown, prefix: string): void {
    if (value === null || typeof value !== "object") {
      setSafeProperty(out, prefix, value);
      return;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        setSafeProperty(out, prefix, []);
        return;
      }
      for (let i = 0; i < value.length; i += 1) {
        const nextKey = prefix ? `${prefix}.${i}` : String(i);
        visit(value[i], nextKey);
      }
      return;
    }

    const keys = Object.keys(value);
    if (keys.length === 0) {
      setSafeProperty(out, prefix, {});
      return;
    }
    for (const key of keys) {
      if (!isSafeKey(key)) {
        throw new Error(`Unsafe key "${key}" is not allowed.`);
      }
      const nextKey = prefix ? `${prefix}.${key}` : key;
      visit((value as Record<string, unknown>)[key], nextKey);
    }
  }

  visit(parsed, "");

  const count = Object.keys(out).length;
  return {
    output: JSON.stringify(out, null, 2),
    message: `Flattened to ${count} key${count === 1 ? "" : "s"}`,
  };
}

function unflattenJson(input: string): ExecutionResult {
  const parsed = parseJsonInput(input);

  if (Array.isArray(parsed)) {
    return {
      output: JSON.stringify(parsed, null, 2),
      message: "Input is already a JSON array",
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      output: JSON.stringify(parsed, null, 2),
      message: "Primitive JSON value unchanged",
    };
  }

  const entries = Object.entries(parsed);
  if (entries.length === 0) {
    return {
      output: "{}",
      message: "Empty JSON object",
    };
  }

  // Validate all keys up front for prototype pollution safety
  const splitEntries = entries.map(([rawKey, value]) => {
    const segments = rawKey.split(".");
    for (const seg of segments) {
      if (!isSafeKey(seg)) {
        throw new Error(`Unsafe key "${seg}" is not allowed.`);
      }
    }
    return { rawKey, segments, value };
  });

  const rootIsArray = splitEntries.every(({ segments }) => isArrayIndexSegment(segments[0]));
  const root: Record<string, unknown> | unknown[] = rootIsArray ? [] : {};

  for (const { rawKey, segments, value } of splitEntries) {
    let current: Record<string, unknown> | unknown[] = root;

    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      const isLast = i === segments.length - 1;
      const key: string | number = Array.isArray(current) && isArrayIndexSegment(seg) ? Number(seg) : seg;

      if (isLast) {
        setSafeProperty(current, key, value);
        break;
      }

      const nextSeg = segments[i + 1];
      const shouldBeArray = isArrayIndexSegment(nextSeg);

      if (!hasOwn(current, key)) {
        const nextContainer: Record<string, unknown> | unknown[] = shouldBeArray ? [] : {};
        setSafeProperty(current, key, nextContainer);
        current = nextContainer;
      } else {
        const existing = (current as Record<string, unknown>)[key];
        if (existing === null || typeof existing !== "object") {
          throw new Error(
            `Conflicting path at "${rawKey}": "${segments.slice(0, i + 1).join(".")}" is not an object or array.`,
          );
        }
        if (Array.isArray(existing) && !isArrayIndexSegment(nextSeg)) {
          // Promote array container to object when non-numeric key shares prefix
          const promoted: Record<string, unknown> = {};
          for (let idx = 0; idx < existing.length; idx += 1) {
            if (idx in existing) {
              setSafeProperty(promoted, String(idx), existing[idx]);
            }
          }
          setSafeProperty(current, key, promoted);
          current = promoted;
        } else {
          current = existing as Record<string, unknown> | unknown[];
        }
      }
    }
  }

  return {
    output: JSON.stringify(root, null, 2),
    message: `Unflattened ${entries.length} key${entries.length === 1 ? "" : "s"}`,
  };
}

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n") || value.includes("\r")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function serializeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "object") {
    return escapeCsvField(JSON.stringify(value));
  }
  return escapeCsvField(String(value));
}

function jsonToCsv(input: string): ExecutionResult {
  const parsed = parseJsonInput(input);
  let rows: Record<string, unknown>[];

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { output: "", message: "Empty JSON array (0 rows)" };
    }
    for (let i = 0; i < parsed.length; i += 1) {
      if (!isPlainObject(parsed[i])) {
        throw new Error(`JSON to CSV expects an array of objects (element at index ${i} is not an object).`);
      }
    }
    rows = parsed as Record<string, unknown>[];
  } else if (isPlainObject(parsed)) {
    rows = [parsed];
  } else {
    throw new Error("JSON to CSV expects a JSON object or an array of objects.");
  }

  const headerSet = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      headerSet.add(key);
    }
  }
  const headers = Array.from(headerSet);

  if (headers.length === 0) {
    return { output: "", message: "JSON objects have no keys" };
  }

  const lines: string[] = [headers.map(escapeCsvField).join(",")];
  for (const row of rows) {
    const cells = headers.map((header) => (hasOwn(row, header) ? serializeCsvCell(row[header]) : ""));
    lines.push(cells.join(","));
  }

  return {
    output: lines.join("\n"),
    message: `Converted ${rows.length} row${rows.length === 1 ? "" : "s"} × ${headers.length} column${headers.length === 1 ? "" : "s"} to CSV`,
  };
}

function parseCsvRecords(input: string): string[][] {
  const records: string[][] = [];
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
      records.push(row);
      row = [];
      field = "";
      fieldStarted = false;
      if (ch === "\r" && i + 1 < len && input[i + 1] === "\n") {
        i += 2;
      } else {
        i += 1;
      }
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
    records.push(row);
  }

  // Drop trailing completely empty line if present
  while (records.length > 0) {
    const last = records[records.length - 1];
    if (last.length === 1 && last[0] === "") {
      records.pop();
    } else {
      break;
    }
  }

  return records;
}

function autoTypeCsvValue(raw: string): unknown {
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  if (raw === "null") {
    return null;
  }
  if (CANONICAL_NUMBER_RE.test(raw)) {
    const num = Number(raw);
    if (Number.isFinite(num)) {
      return num;
    }
  }
  return raw;
}

function csvToJson(input: string): ExecutionResult {
  const records = parseCsvRecords(input);
  if (records.length === 0) {
    return { output: "[]", message: "Empty CSV input" };
  }

  const headers = records[0];
  const objects: Record<string, unknown>[] = [];

  for (let r = 1; r < records.length; r += 1) {
    const row = records[r];
    if (row.length === 1 && row[0] === "" && headers.length > 1) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    const colCount = Math.max(headers.length, row.length);
    for (let c = 0; c < colCount; c += 1) {
      const header = c < headers.length && headers[c] !== "" ? headers[c] : `column_${c + 1}`;
      if (!isSafeKey(header)) {
        throw new Error(`Unsafe column header "${header}" is not allowed.`);
      }
      const rawValue = c < row.length ? row[c] : "";
      setSafeProperty(obj, header, autoTypeCsvValue(rawValue));
    }
    objects.push(obj);
  }

  return {
    output: JSON.stringify(objects, null, 2),
    message: `Converted ${objects.length} row${objects.length === 1 ? "" : "s"} to JSON`,
  };
}

interface FieldSchema {
  type: InferredType;
  optional: boolean;
}

type InferredType =
  | { kind: "primitive"; name: "string" | "number" | "boolean" | "null" | "unknown" }
  | { kind: "array"; element: InferredType }
  | { kind: "object"; fields: Map<string, FieldSchema> }
  | { kind: "union"; members: InferredType[] };

function inferValueType(value: unknown): InferredType {
  if (value === null) {
    return { kind: "primitive", name: "null" };
  }
  if (typeof value === "string") {
    return { kind: "primitive", name: "string" };
  }
  if (typeof value === "number") {
    return { kind: "primitive", name: "number" };
  }
  if (typeof value === "boolean") {
    return { kind: "primitive", name: "boolean" };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { kind: "array", element: { kind: "primitive", name: "unknown" } };
    }
    return { kind: "array", element: mergeTypes(value.map(inferValueType)) };
  }
  if (isPlainObject(value)) {
    const fields = new Map<string, FieldSchema>();
    for (const [k, v] of Object.entries(value)) {
      fields.set(k, { type: inferValueType(v), optional: false });
    }
    return { kind: "object", fields };
  }
  return { kind: "primitive", name: "unknown" };
}

function mergeObjectTypes(
  objects: Extract<InferredType, { kind: "object" }>[],
): Extract<InferredType, { kind: "object" }> {
  const allKeys = new Set<string>();
  for (const obj of objects) {
    for (const key of obj.fields.keys()) {
      allKeys.add(key);
    }
  }

  const mergedFields = new Map<string, FieldSchema>();
  for (const key of allKeys) {
    let optional = false;
    const typesForKey: InferredType[] = [];
    for (const obj of objects) {
      const field = obj.fields.get(key);
      if (!field) {
        optional = true;
      } else {
        if (field.optional) {
          optional = true;
        }
        typesForKey.push(field.type);
      }
    }
    mergedFields.set(key, {
      type: mergeTypes(typesForKey),
      optional,
    });
  }

  return { kind: "object", fields: mergedFields };
}

function mergeTypes(types: InferredType[]): InferredType {
  const flat: InferredType[] = [];
  for (const t of types) {
    if (t.kind === "union") {
      flat.push(...t.members);
    } else {
      flat.push(t);
    }
  }

  const primitives = new Set<"string" | "number" | "boolean" | "null" | "unknown">();
  const arrays: Extract<InferredType, { kind: "array" }>[] = [];
  const objects: Extract<InferredType, { kind: "object" }>[] = [];

  for (const t of flat) {
    if (t.kind === "primitive") {
      primitives.add(t.name);
    } else if (t.kind === "array") {
      arrays.push(t);
    } else if (t.kind === "object") {
      objects.push(t);
    }
  }

  // Drop "unknown" when more specific types exist
  if (primitives.has("unknown") && (primitives.size > 1 || arrays.length > 0 || objects.length > 0)) {
    primitives.delete("unknown");
  }

  const members: InferredType[] = [];
  const primitiveOrder: Array<"string" | "number" | "boolean" | "null" | "unknown"> = [
    "string",
    "number",
    "boolean",
    "null",
    "unknown",
  ];
  for (const p of primitiveOrder) {
    if (primitives.has(p)) {
      members.push({ kind: "primitive", name: p });
    }
  }
  if (arrays.length > 0) {
    members.push({ kind: "array", element: mergeTypes(arrays.map((a) => a.element)) });
  }
  if (objects.length > 0) {
    members.push(mergeObjectTypes(objects));
  }

  if (members.length === 0) {
    return { kind: "primitive", name: "unknown" };
  }
  if (members.length === 1) {
    return members[0];
  }
  return { kind: "union", members };
}

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "Item";
  }
  let name = parts.map((p) => p[0].toUpperCase() + p.slice(1)).join("");
  if (/^\d/.test(name)) {
    name = `Item${name}`;
  }
  return name;
}

function singularizeSimple(name: string): string {
  if (name.length > 4 && name.endsWith("ies")) {
    return `${name.slice(0, -3)}y`;
  }
  if (name.length > 4 && /(?:ches|shes|xes|zes|ses)$/.test(name)) {
    return name.slice(0, -2);
  }
  if (name.length > 2 && name.endsWith("s") && !name.endsWith("ss")) {
    return name.slice(0, -1);
  }
  return name;
}

function formatPropertyKey(key: string): string {
  return IDENTIFIER_RE.test(key) ? key : JSON.stringify(key);
}

function jsonToTypeScript(input: string): ExecutionResult {
  const parsed = parseJsonInput(input);
  const rootType = inferValueType(parsed);

  const usedNames = new Set<string>(["Root"]);
  const declarations: string[] = [];

  function allocName(hint: string): string {
    const base = toPascalCase(hint);
    let candidate = base;
    let counter = 2;
    while (usedNames.has(candidate)) {
      candidate = `${base}${counter}`;
      counter += 1;
    }
    usedNames.add(candidate);
    return candidate;
  }

  function emitInterface(name: string, objType: Extract<InferredType, { kind: "object" }>): void {
    const index = declarations.length;
    declarations.push(""); // Reserve slot so parent appears before children

    const lines: string[] = [];
    for (const [key, field] of objType.fields.entries()) {
      const optionalMark = field.optional ? "?" : "";
      const typeStr = renderType(field.type, key);
      lines.push(`  ${formatPropertyKey(key)}${optionalMark}: ${typeStr};`);
    }

    if (lines.length === 0) {
      declarations[index] = `export interface ${name} {}`;
    } else {
      declarations[index] = `export interface ${name} {\n${lines.join("\n")}\n}`;
    }
  }

  function renderType(type: InferredType, keyHint: string): string {
    switch (type.kind) {
      case "primitive":
        return type.name;
      case "array": {
        const elementHint = singularizeSimple(keyHint);
        const elemStr = renderType(type.element, elementHint);
        if (type.element.kind === "union") {
          return `(${elemStr})[]`;
        }
        return `${elemStr}[]`;
      }
      case "object": {
        if (type.fields.size === 0) {
          return "Record<string, unknown>";
        }
        const interfaceName = allocName(keyHint);
        emitInterface(interfaceName, type);
        return interfaceName;
      }
      case "union":
        return type.members.map((m) => renderType(m, keyHint)).join(" | ");
    }
  }

  if (rootType.kind === "object") {
    emitInterface("Root", rootType);
  } else if (rootType.kind === "array" && rootType.element.kind === "object" && rootType.element.fields.size > 0) {
    const itemName = allocName("RootItem");
    declarations.push(`export type Root = ${itemName}[];`);
    emitInterface(itemName, rootType.element);
  } else {
    const rootExpr = renderType(rootType, "RootItem");
    declarations.unshift(`export type Root = ${rootExpr};`);
  }

  return {
    output: declarations.join("\n\n"),
    message: `Generated ${declarations.length} TypeScript declaration${declarations.length === 1 ? "" : "s"}`,
  };
}

export function transformJsonTools(input: string, mode: JsonTransformMode): ExecutionResult {
  if (input.trim() === "") {
    return { output: "", message: "Empty input" };
  }

  switch (mode) {
    case "flatten":
      return flattenJson(input);
    case "unflatten":
      return unflattenJson(input);
    case "jsonToCsv":
      return jsonToCsv(input);
    case "csvToJson":
      return csvToJson(input);
    case "jsonToTypeScript":
      return jsonToTypeScript(input);
  }
}
