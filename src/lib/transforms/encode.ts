import { createHmac, createHash, randomBytes } from "node:crypto";
import { decode as decodeEntities, encode as encodeEntities } from "html-entities";
import { parseCount } from "../params";
import { joinLines, splitLinesPreserveEmpty } from "../types";

export type EncodingType =
  | "url"
  | "urlFull"
  | "formUrlEncoded"
  | "html"
  | "htmlNonAscii"
  | "htmlAllNamed"
  | "xml"
  | "json"
  | "unicodeEscape"
  | "base64";

export type JwtDirection = "decode" | "encodeHS256" | "encodeUnsigned";
export type JsonEscapeMode = "escape" | "unescape" | "linesToJsonStrings";
export type QuoteType = "all" | "double" | "single" | "backtick";
export type HashAlgorithm = "md5" | "sha1" | "sha224" | "sha256" | "sha384" | "sha512";
export type HashMode = "whole" | "eachLine" | "random";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function previewText(text: string): string {
  return text.length > 20 ? `${text.substring(0, 20)}...` : text;
}

function mapEachLinePreserveEol(input: string, fn: (line: string) => string): string {
  const eol = input.includes("\r\n") ? "\r\n" : "\n";
  let text = input.replace(/\r\n/g, "\n");
  const hadTrailingNewline = text.endsWith("\n");
  if (hadTrailingNewline) {
    text = text.slice(0, -1);
  }
  const transformed = joinLines(splitLinesPreserveEmpty(text).map(fn));
  let out = eol === "\r\n" ? transformed.replace(/\n/g, eol) : transformed;
  if (hadTrailingNewline && out !== "") {
    out += eol;
  }
  return out;
}

function encodeFormComponent(value: string): string {
  return new URLSearchParams([["", value]]).toString().slice(1);
}

function decodeFormComponent(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    throw new Error(`Invalid URL-encoded text: "${previewText(value)}"`);
  }
}

function appendFormEntry(params: URLSearchParams, key: string, value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item === null || item === undefined) {
        params.append(key, "");
      } else if (typeof item === "object") {
        params.append(key, JSON.stringify(item));
      } else {
        params.append(key, String(item));
      }
    }
    return;
  }
  if (value === null || value === undefined) {
    params.append(key, "");
  } else if (typeof value === "object") {
    params.append(key, JSON.stringify(value));
  } else {
    params.append(key, String(value));
  }
}

function encodeFormUrlEncoded(text: string): string {
  if (text === "") {
    return "";
  }
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = undefined;
    }
    if (isPlainObject(parsed)) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(parsed)) {
        appendFormEntry(params, key, value);
      }
      return params.toString();
    }
  }

  const lines = splitLinesPreserveEmpty(text);
  const nonEmptyLines = lines.filter((line) => line !== "");
  const allKeyValueLines = nonEmptyLines.length > 0 && nonEmptyLines.every((line) => line.indexOf("=") > 0);
  if (allKeyValueLines) {
    const params = new URLSearchParams();
    for (const line of nonEmptyLines) {
      const eqIndex = line.indexOf("=");
      params.append(line.slice(0, eqIndex), line.slice(eqIndex + 1));
    }
    return params.toString();
  }

  return encodeFormComponent(text);
}

function decodeFormUrlEncoded(text: string): string {
  if (text === "") {
    return "";
  }
  if (text.includes("=") && !/\s/.test(text)) {
    const segments = text.split("&").filter((seg) => seg !== "");
    if (segments.length > 0 && segments.every((seg) => seg.indexOf("=") > 0)) {
      const decodedPairs = segments.map((seg) => {
        const eqIndex = seg.indexOf("=");
        const key = decodeFormComponent(seg.slice(0, eqIndex));
        const val = decodeFormComponent(seg.slice(eqIndex + 1));
        return `${key}=${val}`;
      });
      return joinLines(decodedPairs);
    }
  }
  return decodeFormComponent(text);
}

function decodeBase64Strict(text: string, allowBase64Url = true): string {
  let normalized = text.replace(/\s+/g, "");
  if (normalized.length === 0) {
    return "";
  }
  if (allowBase64Url) {
    normalized = normalized.replace(/-/g, "+").replace(/_/g, "/");
  }
  const isValidBase64 =
    normalized.length % 4 !== 1 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(normalized) &&
    (!normalized.includes("=") || normalized.length % 4 === 0);
  if (!isValidBase64) {
    throw new Error(`Invalid Base64 input: "${previewText(text)}"`);
  }
  if (!normalized.includes("=") && normalized.length % 4 !== 0) {
    normalized = normalized.padEnd(normalized.length + (4 - (normalized.length % 4)), "=");
  }
  return Buffer.from(normalized, "base64").toString("utf8");
}

function encodeSingle(text: string, type: EncodingType): string {
  switch (type) {
    case "url":
      return encodeURIComponent(text);
    case "urlFull":
      return encodeURI(text);
    case "formUrlEncoded":
      return encodeFormUrlEncoded(text);
    case "html":
      return encodeEntities(text, { level: "html5", mode: "specialChars" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "htmlNonAscii":
      return encodeEntities(text, { level: "html5", mode: "nonAsciiPrintable" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "htmlAllNamed":
      return encodeEntities(text, { level: "html5", mode: "extensive" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "xml":
      return encodeEntities(text, { level: "xml" }).replace(/\r?\n/g, "&#10;").replace(/\r/g, "&#13;");
    case "json": {
      const jsonified = JSON.stringify(text);
      return jsonified.substring(1, jsonified.length - 1);
    }
    case "unicodeEscape": {
      let result = "";
      for (let i = 0; i < text.length; i++) {
        const hex = "000" + text[i].charCodeAt(0).toString(16);
        result += "\\u" + hex.substring(hex.length - 4);
      }
      return result;
    }
    case "base64":
      return Buffer.from(text, "utf8").toString("base64");
  }
}

function decodeSingle(text: string, type: EncodingType): string {
  switch (type) {
    case "url":
      try {
        return decodeURIComponent(text);
      } catch {
        throw new Error(`Invalid URL-encoded text: "${previewText(text)}"`);
      }
    case "urlFull":
      try {
        return decodeURI(text);
      } catch {
        throw new Error(`Invalid URI-encoded text: "${previewText(text)}"`);
      }
    case "formUrlEncoded":
      return decodeFormUrlEncoded(text);
    case "html":
    case "htmlNonAscii":
    case "htmlAllNamed":
      return decodeEntities(text, { level: "html5" });
    case "xml":
      return decodeEntities(text, { level: "xml" });
    case "json": {
      try {
        const parsed: unknown = JSON.parse(`"${text}"`);
        if (typeof parsed !== "string") {
          throw new Error("Not a valid JSON escaped string.");
        }
        return parsed;
      } catch {
        throw new Error(`Invalid JSON escaped text: "${previewText(text)}"`);
      }
    }
    case "unicodeEscape":
      return text.replace(/\\u([0-9a-fA-F]{4})/g, (_match, hex: string) =>
        String.fromCharCode(Number.parseInt(hex, 16)),
      );
    case "base64":
      return decodeBase64Strict(text, true);
  }
}

export function modifyEncoding(
  input: string,
  type: EncodingType,
  direction: "encode" | "decode",
  onEachLine: boolean,
): string {
  const fn = direction === "encode" ? encodeSingle : decodeSingle;
  if (!onEachLine) {
    return fn(input, type);
  }
  return mapEachLinePreserveEol(input, (line) => fn(line, type));
}

export function linesToJsonStrings(input: string): string {
  if (input === "") {
    return "";
  }
  return mapEachLinePreserveEol(input, (line) => JSON.stringify(line));
}

export function transformJsonEscape(input: string, mode: JsonEscapeMode): string {
  switch (mode) {
    case "escape":
      return modifyEncoding(input, "json", "encode", false);
    case "unescape":
      return modifyEncoding(input, "json", "decode", false);
    case "linesToJsonStrings":
      return linesToJsonStrings(input);
  }
}

function decodeJwtSegment(segment: string, label: string): Record<string, unknown> {
  if (!/^[A-Za-z0-9\-_]+={0,2}$/.test(segment)) {
    throw new Error(`Invalid JWT ${label}: invalid base64url characters.`);
  }
  let decodedText: string;
  try {
    decodedText = decodeBase64Strict(segment, true);
  } catch {
    throw new Error(`Invalid JWT ${label}: failed to decode base64url.`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodedText);
  } catch {
    throw new Error(`Invalid JWT ${label}: not valid JSON.`);
  }
  if (!isPlainObject(parsed)) {
    throw new Error(`Invalid JWT ${label}: expected a JSON object.`);
  }
  return parsed;
}

export function decodeJwt(input: string): string {
  const stripped = input
    .trim()
    .replace(/^Bearer\s+/i, "")
    .trim();
  if (stripped === "") {
    throw new Error("Invalid JWT: input is empty.");
  }
  const parts = stripped.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT: expected 3 dot-separated segments (header.payload.signature).");
  }
  const header = decodeJwtSegment(parts[0], "header");
  const payload = decodeJwtSegment(parts[1], "payload");

  const claimsInfo: Record<string, unknown> = {};
  for (const claim of ["iat", "exp", "nbf"] as const) {
    const value = payload[claim];
    if (typeof value === "number" && Number.isFinite(value)) {
      claimsInfo[claim] = new Date(value * 1000).toISOString();
    }
  }
  if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
    claimsInfo.expired = payload.exp * 1000 <= Date.now();
  }

  return JSON.stringify({ header, payload, claimsInfo }, null, 2);
}

function isJwtEnvelope(
  obj: Record<string, unknown>,
): obj is { header: Record<string, unknown>; payload: Record<string, unknown> } {
  const keys = Object.keys(obj);
  const allowedKeys = new Set(["header", "payload", "claimsInfo"]);
  return (
    keys.length >= 2 && keys.every((k) => allowedKeys.has(k)) && isPlainObject(obj.header) && isPlainObject(obj.payload)
  );
}

export function encodeJwt(input: string, direction: "encodeHS256" | "encodeUnsigned", secret?: string): string {
  const trimmed = input.trim();
  if (trimmed === "") {
    throw new Error("JWT payload input is empty.");
  }
  if (direction === "encodeHS256" && (!secret || secret.length === 0)) {
    throw new Error("A signing secret is required for HS256 JWT encoding.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON input for JWT: ${message}`);
  }
  if (!isPlainObject(parsed)) {
    throw new Error("JWT input must be a JSON object.");
  }

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  if (isJwtEnvelope(parsed)) {
    header = { ...parsed.header };
    payload = parsed.payload;
  } else {
    header = { typ: "JWT" };
    payload = parsed;
  }

  if (typeof header.typ === "undefined") {
    header.typ = "JWT";
  }
  header.alg = direction === "encodeHS256" ? "HS256" : "none";

  const encodedHeader = Buffer.from(JSON.stringify(header), "utf8").toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  if (direction === "encodeUnsigned") {
    return `${signingInput}.`;
  }

  const signature = createHmac("sha256", secret!).update(signingInput).digest("base64url");
  return `${signingInput}.${signature}`;
}

export function transformJwt(input: string, direction: JwtDirection, secret?: string): string {
  if (direction === "decode") {
    return decodeJwt(input);
  }
  return encodeJwt(input, direction, secret);
}

function getTargetQuotes(quoteType: QuoteType): Set<string> {
  switch (quoteType) {
    case "double":
      return new Set(['"']);
    case "single":
      return new Set(["'"]);
    case "backtick":
      return new Set(["`"]);
    case "all":
      return new Set(['"', "'", "`"]);
  }
}

export function escapeQuotes(input: string, direction: "escape" | "unescape", quoteType: QuoteType): string {
  const targets = getTargetQuotes(quoteType);
  let result = "";
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (targets.has(ch)) {
      let backslashes = 0;
      let j = i - 1;
      while (j >= 0 && input[j] === "\\") {
        backslashes++;
        j--;
      }
      if (direction === "escape") {
        if (backslashes % 2 === 0) {
          result += "\\";
        }
        result += ch;
      } else {
        if (backslashes % 2 === 1 && result.endsWith("\\")) {
          result = result.slice(0, -1);
        }
        result += ch;
      }
    } else {
      result += ch;
    }
    i++;
  }
  return result;
}

export function hashText(input: string, algorithm: HashAlgorithm, mode: HashMode, rawCount?: string): string {
  if (mode === "random") {
    const count = parseCount(rawCount, 5);
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      lines.push(createHash(algorithm).update(randomBytes(32)).digest("hex"));
    }
    return joinLines(lines);
  }
  if (mode === "eachLine") {
    return mapEachLinePreserveEol(input, (line) => createHash(algorithm).update(line, "utf8").digest("hex"));
  }
  return createHash(algorithm).update(input, "utf8").digest("hex");
}
