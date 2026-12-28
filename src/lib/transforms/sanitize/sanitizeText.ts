import { decode as decodeHtmlEntities } from "html-entities";
import stripAnsi from "strip-ansi";

const LATIN_REPLACEMENTS: Record<string, string> = {
  ł: "l",
  Ł: "L",
  đ: "d",
  Đ: "D",
  ø: "o",
  Ø: "O",
  ß: "ss",
  æ: "ae",
  Æ: "AE",
  œ: "oe",
  Œ: "OE",
};

export type SanitizeTextMode = "htmlTags" | "ansi" | "control" | "ansiAndControl" | "nonAscii" | "diacritics";

export function removeControlCharacters(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
}

export function removeAnsiEscapeCodes(input: string): string {
  return stripAnsi(input);
}

export function stripHtmlTags(input: string): string {
  const withoutNonContent = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  const withoutTags = withoutNonContent.replace(
    /<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?\s*\/?>|<!DOCTYPE[^>]*>/gi,
    "",
  );
  return decodeHtmlEntities(withoutTags);
}

export function removeNonAscii(input: string): string {
  return input.replace(/[^\x20-\x7e\t\n\r]/g, "");
}

export function removeDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[łŁđĐøØßæÆœŒ]/g, (ch) => LATIN_REPLACEMENTS[ch] ?? ch);
}

export function sanitizeText(input: string, mode: SanitizeTextMode): string {
  switch (mode) {
    case "htmlTags":
      return stripHtmlTags(input);
    case "ansi":
      return removeAnsiEscapeCodes(input);
    case "control":
      return removeControlCharacters(input);
    case "ansiAndControl":
      return removeControlCharacters(removeAnsiEscapeCodes(input));
    case "nonAscii":
      return removeNonAscii(input);
    case "diacritics":
      return removeDiacritics(input);
  }
}
