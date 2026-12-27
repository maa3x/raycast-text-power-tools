import { randomInt } from "node:crypto";
import { decode as decodeHtmlEntities } from "html-entities";
import stripAnsi from "strip-ansi";
import { countGraphemes, segmentGraphemes } from "../text";
import { joinLines, splitLinesPreserveEmpty } from "../types";
import { EMAIL_REGEX_SOURCE, IP_REGEX_SOURCE, URL_REGEX_SOURCE, trimTrailingUrlPunctuation } from "./extract";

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

const ALPHANUMERIC_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export type CleanWhitespaceMode =
  | "collapseSpaces"
  | "collapseAll"
  | "removeWhitespace"
  | "removeNewLines"
  | "trimAndRemoveNewLines"
  | "removeEmptyAll"
  | "removeEmptySurplus"
  | "removeBlankAll"
  | "removeBlankSurplus";

export type SanitizeTextMode = "htmlTags" | "ansi" | "control" | "ansiAndControl" | "nonAscii" | "diacritics";

export type UnicodeNormalizeForm = "nfc" | "nfd" | "nfkc" | "nfkd";

export type TruncatePosition = "end" | "start" | "middle";

export type RedactObfuscateMode =
  "redactAll" | "redactEmail" | "redactIp" | "redactUrl" | "obfuscateWords" | "obfuscateChars";

function withLineEndingPreserved(input: string, fn: (normalized: string) => string): string {
  const eol = input.includes("\r\n") ? "\r\n" : "\n";
  let text = input.replace(/\r\n/g, "\n");
  const hadTrailingNewline = text.endsWith("\n");
  if (hadTrailingNewline) {
    text = text.slice(0, -1);
  }
  const out = fn(text);
  let restored = eol === "\r\n" ? out.replace(/\n/g, eol) : out;
  if (hadTrailingNewline && restored !== "") {
    restored += eol;
  }
  return restored;
}

export function trimLines(input: string, direction: "start" | "end" | "both"): string {
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      if (direction === "start") {
        return line.trimStart();
      }
      if (direction === "end") {
        return line.trimEnd();
      }
      return line.trim();
    }),
  );
}

export function removeNewLines(input: string, trimWhitespace: boolean): string {
  const lines = splitLinesPreserveEmpty(input);
  return lines.map((line) => (trimWhitespace ? line.trim() : line)).join("");
}

export function replaceWhitespaceWithSingleSpace(input: string): string {
  return joinLines(splitLinesPreserveEmpty(input).map((line) => line.replace(/\s+/g, " ")));
}

export function replaceNewLinesAndWhitespaceWithSingleSpace(input: string): string {
  return input.replace(/\s+/g, " ");
}

export function removeEmptyOrBlankLines(
  input: string,
  options: { type: "empty" | "blank"; onlySurplus: boolean },
): string {
  const result: string[] = [];
  let prevRemoved = false;

  for (const line of splitLinesPreserveEmpty(input)) {
    const shouldRemove = options.type === "blank" ? !line || /^\s+$/.test(line) : !line;
    if (!shouldRemove || (shouldRemove && !prevRemoved && options.onlySurplus)) {
      result.push(line);
    }
    prevRemoved = shouldRemove;
  }

  return joinLines(result);
}

export function cleanWhitespace(input: string, mode: CleanWhitespaceMode): string {
  switch (mode) {
    case "removeWhitespace":
      return input.replace(/\s+/g, "");
    case "removeNewLines":
      return removeNewLines(input, false);
    case "trimAndRemoveNewLines":
      return removeNewLines(input, true);
    case "collapseAll":
      return replaceNewLinesAndWhitespaceWithSingleSpace(input);
    case "removeEmptyAll":
      return withLineEndingPreserved(input, (t) => removeEmptyOrBlankLines(t, { type: "empty", onlySurplus: false }));
    case "removeEmptySurplus":
      return withLineEndingPreserved(input, (t) => removeEmptyOrBlankLines(t, { type: "empty", onlySurplus: true }));
    case "removeBlankAll":
      return withLineEndingPreserved(input, (t) => removeEmptyOrBlankLines(t, { type: "blank", onlySurplus: false }));
    case "removeBlankSurplus":
      return withLineEndingPreserved(input, (t) => removeEmptyOrBlankLines(t, { type: "blank", onlySurplus: true }));
    case "collapseSpaces":
      return withLineEndingPreserved(input, replaceWhitespaceWithSingleSpace);
  }
}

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

export function unicodeNormalizeLines(input: string, form: UnicodeNormalizeForm): string {
  const normalizedForm = form.toUpperCase() as "NFC" | "NFD" | "NFKC" | "NFKD";
  return joinLines(splitLinesPreserveEmpty(input).map((line) => line.normalize(normalizedForm)));
}

export function truncateLines(input: string, maxLength: number, position: TruncatePosition, ellipsis = "..."): string {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new Error("Max length must be a positive integer.");
  }

  const ellipsisGraphemes = segmentGraphemes(ellipsis);

  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      const graphemes = segmentGraphemes(line);
      if (graphemes.length <= maxLength) {
        return line;
      }
      if (ellipsisGraphemes.length >= maxLength) {
        return ellipsisGraphemes.slice(0, maxLength).join("");
      }
      const keep = maxLength - ellipsisGraphemes.length;
      if (position === "start") {
        return `${ellipsis}${graphemes.slice(graphemes.length - keep).join("")}`;
      }
      if (position === "middle") {
        const head = Math.ceil(keep / 2);
        const tail = keep - head;
        const tailStr = tail > 0 ? graphemes.slice(graphemes.length - tail).join("") : "";
        return `${graphemes.slice(0, head).join("")}${ellipsis}${tailStr}`;
      }
      return `${graphemes.slice(0, keep).join("")}${ellipsis}`;
    }),
  );
}

function randomAlphanumeric(length: number): string {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += ALPHANUMERIC_CHARS[randomInt(0, ALPHANUMERIC_CHARS.length)];
  }
  return result;
}

export function redactObfuscate(input: string, mode: RedactObfuscateMode, replacement = "[REDACTED]"): string {
  switch (mode) {
    case "redactUrl":
      return input.replace(new RegExp(URL_REGEX_SOURCE, "gi"), (raw) => {
        const clean = trimTrailingUrlPunctuation(raw);
        return `${replacement}${raw.slice(clean.length)}`;
      });
    case "redactEmail":
      return input.replace(new RegExp(EMAIL_REGEX_SOURCE, "g"), replacement);
    case "redactIp":
      return input.replace(new RegExp(IP_REGEX_SOURCE, "g"), replacement);
    case "redactAll": {
      const combined = new RegExp(`(${URL_REGEX_SOURCE})|(${EMAIL_REGEX_SOURCE})|(${IP_REGEX_SOURCE})`, "gi");
      return input.replace(combined, (full, urlMatch?: string) => {
        if (urlMatch !== undefined) {
          const clean = trimTrailingUrlPunctuation(urlMatch);
          return `${replacement}${urlMatch.slice(clean.length)}`;
        }
        return replacement;
      });
    }
    case "obfuscateWords":
      return input.replace(/[\p{L}\p{N}]+/gu, (word) => randomAlphanumeric(countGraphemes(word)));
    case "obfuscateChars":
      return input.replace(/\S+/gu, (chunk) => randomAlphanumeric(countGraphemes(chunk)));
  }
}
