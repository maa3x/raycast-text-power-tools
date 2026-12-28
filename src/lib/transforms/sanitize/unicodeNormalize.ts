import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type UnicodeNormalizeForm = "nfc" | "nfd" | "nfkc" | "nfkd";

export function unicodeNormalizeLines(input: string, form: UnicodeNormalizeForm): string {
  const normalizedForm = form.toUpperCase() as "NFC" | "NFD" | "NFKC" | "NFKD";
  return joinLines(splitLinesPreserveEmpty(input).map((line) => line.normalize(normalizedForm)));
}
