import { joinLines, splitLinesPreserveEmpty } from "../../types";
import { isPlainObject, mapEachLinePreserveEol, previewText } from "./shared";

export type UrlEncodingType = "url" | "urlFull" | "urlPathAndQuery" | "formUrlEncoded";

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

function encodeComponentSafe(value: string): string {
  return encodeURIComponent(value);
}

function decodeComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new Error(`Invalid URL-encoded text: "${previewText(value)}"`);
  }
}

function transformUrlPathAndQuery(text: string, direction: "encode" | "decode"): string {
  if (text === "") {
    return "";
  }
  const fn = direction === "encode" ? encodeComponentSafe : decodeComponentSafe;

  const hashIndex = text.indexOf("#");
  const beforeHash = hashIndex >= 0 ? text.slice(0, hashIndex) : text;
  const hashPart = hashIndex >= 0 ? `#${fn(text.slice(hashIndex + 1))}` : "";

  const queryIndex = beforeHash.indexOf("?");
  const beforeQuery = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash;
  let queryPart = "";
  if (queryIndex >= 0) {
    const rawQuery = beforeHash.slice(queryIndex + 1);
    const transformedQuery = rawQuery
      .split("&")
      .map((pair) => {
        if (pair === "") {
          return "";
        }
        const eqIndex = pair.indexOf("=");
        if (eqIndex < 0) {
          return fn(pair);
        }
        const key = fn(pair.slice(0, eqIndex));
        const val = fn(pair.slice(eqIndex + 1));
        return `${key}=${val}`;
      })
      .join("&");
    queryPart = `?${transformedQuery}`;
  }

  const originMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/]*)(.*)$/.exec(beforeQuery);
  const origin = originMatch ? originMatch[1] : "";
  const rawPath = originMatch ? originMatch[2] : beforeQuery;
  const transformedPath = rawPath.split("/").map(fn).join("/");

  return `${origin}${transformedPath}${queryPart}${hashPart}`;
}

function encodeUrlSingle(text: string, type: UrlEncodingType): string {
  switch (type) {
    case "url":
      return encodeURIComponent(text);
    case "urlFull":
      return encodeURI(text);
    case "urlPathAndQuery":
      return transformUrlPathAndQuery(text, "encode");
    case "formUrlEncoded":
      return encodeFormUrlEncoded(text);
  }
}

function decodeUrlSingle(text: string, type: UrlEncodingType): string {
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
    case "urlPathAndQuery":
      return transformUrlPathAndQuery(text, "decode");
    case "formUrlEncoded":
      return decodeFormUrlEncoded(text);
  }
}

export function transformUrlEncoding(
  input: string,
  type: UrlEncodingType,
  direction: "encode" | "decode",
  onEachLine: boolean,
): string {
  const fn = direction === "encode" ? encodeUrlSingle : decodeUrlSingle;
  if (!onEachLine) {
    return fn(input, type);
  }
  return mapEachLinePreserveEol(input, (line) => fn(line, type));
}
