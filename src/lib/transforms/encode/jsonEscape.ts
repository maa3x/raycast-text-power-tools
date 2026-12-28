import { mapEachLinePreserveEol, previewText } from "./shared";

export type JsonEscapeMode = "escape" | "unescape" | "linesToJsonStrings";

export function encodeJsonString(text: string): string {
  const jsonified = JSON.stringify(text);
  return jsonified.substring(1, jsonified.length - 1);
}

export function decodeJsonString(text: string): string {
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

export function transformJsonStringEncoding(
  input: string,
  direction: "encode" | "decode",
  onEachLine: boolean,
): string {
  const fn = direction === "encode" ? encodeJsonString : decodeJsonString;
  if (!onEachLine) {
    return fn(input);
  }
  return mapEachLinePreserveEol(input, fn);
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
      return encodeJsonString(input);
    case "unescape":
      return decodeJsonString(input);
    case "linesToJsonStrings":
      return linesToJsonStrings(input);
  }
}
