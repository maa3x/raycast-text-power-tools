import { MAX_OUTPUT_CHARS } from "../../params";
import { segmentGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";
import { splitWords } from "./shared";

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

export function latinizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[łŁđĐøØßæÆœŒ]/g, (ch) => LATIN_REPLACEMENTS[ch] ?? ch);
}

export function slugifyText(input: string): string {
  return latinizeText(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function slugifyLines(input: string, unicode: boolean, separator: string) {
  if (separator.length > 16) throw new Error("Use a separator of 16 characters or fewer.");
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      if (!unicode) return slugifyText(line).split("-").join(separator);
      const words = line
        .normalize("NFC")
        .toLowerCase()
        .match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:\u200c[\p{L}\p{N}\p{M}]+)*/gu);
      return words?.join(separator) ?? "";
    }),
  );
}

export function reverseGraphemes(input: string): string {
  return segmentGraphemes(input).reverse().join("");
}

export function separateWords(
  input: string,
  separator: "space" | "forwardSlash" | "backslash",
  custom?: string,
  splitDigits = false,
): string {
  const sep = custom || (separator === "forwardSlash" ? "/" : separator === "backslash" ? "\\" : " ");
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      const words = splitWords(line);
      if (splitDigits) return words.flatMap((word) => word.split(/(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})/u)).join(sep);
      return words.join(sep);
    }),
  );
}

export function repeatText(input: string, count: number, separator = ""): string {
  if (!Number.isInteger(count) || count < 2) {
    throw new Error("Repeat count must be an integer of at least 2.");
  }
  if (input.length * count + separator.length * (count - 1) > MAX_OUTPUT_CHARS) {
    throw new Error("Result would be too large to generate.");
  }
  return separator ? (input + separator).repeat(count - 1) + input : input.repeat(count);
}

export type TextTransformType = "reverseWords" | "reverse" | "latinize" | "slugify" | "nfc" | "nfd" | "nfkc" | "nfkd";

export function transformTextLines(input: string, type: TextTransformType): string {
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      switch (type) {
        case "reverseWords": {
          const words = line.match(/\S+/gu) ?? [];
          return line.replace(/\S+/gu, () => words.pop() ?? "");
        }
        case "reverse":
          return reverseGraphemes(line);
        case "latinize":
          return latinizeText(line);
        case "slugify":
          return slugifyText(line);
        case "nfc":
          return line.normalize("NFC");
        case "nfd":
          return line.normalize("NFD");
        case "nfkc":
          return line.normalize("NFKC");
        case "nfkd":
          return line.normalize("NFKD");
      }
    }),
  );
}
