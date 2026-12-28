import { mapEachLinePreserveEol } from "./shared";

function encodeUnicodeSingle(text: string): string {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const hex = "000" + text[i].charCodeAt(0).toString(16);
    result += "\\u" + hex.substring(hex.length - 4);
  }
  return result;
}

function decodeUnicodeSingle(text: string): string {
  return text.replace(/\\u([0-9a-fA-F]{4})/g, (_match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));
}

export function transformUnicodeEscapes(input: string, direction: "encode" | "decode", onEachLine: boolean): string {
  const fn = direction === "encode" ? encodeUnicodeSingle : decodeUnicodeSingle;
  if (!onEachLine) {
    return fn(input);
  }
  return mapEachLinePreserveEol(input, fn);
}
