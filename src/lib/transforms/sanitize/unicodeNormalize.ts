import { segmentGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type UnicodeNormalizeForm = "nfc" | "nfd" | "nfkc" | "nfkd";
export type UnicodeNormalizeReport = "transformed" | "changedOnly";

function formatCodePoints(text: string): string {
  return Array.from(text, (ch) => {
    const codePoint = ch.codePointAt(0) ?? 0;
    return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
  }).join(" ");
}

export function formatUnicodeNormalizationChanges(
  input: string,
  form: UnicodeNormalizeForm,
): { output: string; changeCount: number } {
  const normalizedForm = form.toUpperCase() as "NFC" | "NFD" | "NFKC" | "NFKD";
  const changes: string[] = [];

  for (const line of splitLinesPreserveEmpty(input)) {
    for (const grapheme of segmentGraphemes(line)) {
      const normalized = grapheme.normalize(normalizedForm);
      if (normalized !== grapheme) {
        changes.push(`${formatCodePoints(grapheme)} -> ${formatCodePoints(normalized)}`);
      }
    }
  }

  return {
    output: joinLines(changes),
    changeCount: changes.length,
  };
}

export function unicodeNormalizeLines(
  input: string,
  form: UnicodeNormalizeForm,
  report: UnicodeNormalizeReport = "transformed",
): string {
  if (report === "changedOnly") {
    return formatUnicodeNormalizationChanges(input, form).output;
  }
  const normalizedForm = form.toUpperCase() as "NFC" | "NFD" | "NFKC" | "NFKD";
  return joinLines(splitLinesPreserveEmpty(input).map((line) => line.normalize(normalizedForm)));
}
