import { getGraphemeSegmenter, normalizeLocale } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type WordSortMethod = "alphabetical" | "alphabeticalInsensitive" | "natural" | "length";

let _wordSegmenter: Intl.Segmenter | undefined;

export function getWordSegmenter(): Intl.Segmenter {
  return (_wordSegmenter ??= new Intl.Segmenter(undefined, { granularity: "word" }));
}

export function countWords(text: string): number {
  let count = 0;
  for (const segment of getWordSegmenter().segment(text)) {
    if (segment.isWordLike) {
      count++;
    }
  }
  return count;
}

export function sliceFromGrapheme(text: string, startIndex: number): string {
  if (startIndex <= 0) {
    return text;
  }
  let i = 0;
  for (const seg of getGraphemeSegmenter().segment(text)) {
    if (i === startIndex) {
      return text.slice(seg.index);
    }
    i++;
  }
  return "";
}

export function compareNumbers<T extends number | bigint>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function shuffleArray(array: string[]): void {
  let currentIndex = array.length;
  while (currentIndex !== 0) {
    const randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex -= 1;
    const temp = array[currentIndex];
    array[currentIndex] = array[randomIndex];
    array[randomIndex] = temp;
  }
}

export function transformParagraphs(input: string, transform: (paragraph: string) => string): string {
  const lines = splitLinesPreserveEmpty(input);
  const output: string[] = [];
  let start = 0;
  for (let i = 0; i <= lines.length; i++) {
    if (i === lines.length || !lines[i].trim()) {
      if (start < i) output.push(transform(joinLines(lines.slice(start, i))));
      if (i < lines.length) output.push(lines[i]);
      start = i + 1;
    }
  }
  return joinLines(output);
}

export function reverseLines(input: string, paragraphs = false): string {
  if (paragraphs) return transformParagraphs(input, reverseLines);
  const lines = [...splitLinesPreserveEmpty(input)];
  lines.reverse();
  return joinLines(lines);
}

export function shuffleLines(input: string, first = 0, last = 0): string {
  const lines = splitLinesPreserveEmpty(input);
  if (first < 0 || last < 0 || first + last > lines.length) throw new Error("Fixed lines must fit within the input.");
  const end = lines.length - last;
  const middle = lines.slice(first, end);
  shuffleArray(middle);
  return joinLines([...lines.slice(0, first), ...middle, ...lines.slice(end)]);
}

export function sortLinesAtColumn(
  input: string,
  caseSensitive: boolean,
  direction: "ascending" | "descending",
  column1Based = 1,
  locale?: string,
): string {
  if (!Number.isInteger(column1Based) || column1Based < 1) {
    throw new Error("Column must be a positive integer.");
  }
  const dir = direction === "descending" ? -1 : 1;
  const colIndex = Math.max(0, column1Based - 1);
  const safeLocale = normalizeLocale(locale);
  const collator = caseSensitive
    ? new Intl.Collator(safeLocale, { sensitivity: "variant", caseFirst: "upper" })
    : new Intl.Collator(safeLocale, { sensitivity: "accent" });

  const mapped = splitLinesPreserveEmpty(input).map((line) => ({ line, col: sliceFromGrapheme(line, colIndex) }));
  mapped.sort((a, b) => {
    const cmp = a.col === "" && b.col === "" ? collator.compare(a.line, b.line) : collator.compare(a.col, b.col);
    return cmp * dir;
  });
  return joinLines(mapped.map((item) => item.line));
}

export function sortLineWords(
  input: string,
  method: WordSortMethod,
  direction: "ascending" | "descending",
  separator?: string,
  locale?: string,
  preservePunctuation = false,
): string {
  const dir = direction === "descending" ? -1 : 1;
  const safeLocale = normalizeLocale(locale);
  let variantCollator: Intl.Collator | undefined;
  let naturalCollator: Intl.Collator | undefined;
  const getVariantCollator = () =>
    (variantCollator ??= new Intl.Collator(safeLocale, { sensitivity: "variant", caseFirst: "upper" }));
  const getNaturalCollator = () =>
    (naturalCollator ??= new Intl.Collator(safeLocale, { numeric: true, sensitivity: "base" }));

  const compareTokens = (a: string, b: string): number => {
    switch (method) {
      case "alphabeticalInsensitive":
        return a.localeCompare(b, safeLocale, { sensitivity: "base" }) * dir;
      case "natural":
        return getNaturalCollator().compare(a, b) * dir;
      case "length": {
        const lenDiff = compareNumbers(a.length, b.length);
        return (lenDiff !== 0 ? lenDiff : getVariantCollator().compare(a, b)) * dir;
      }
      case "alphabetical":
      default:
        return getVariantCollator().compare(a, b) * dir;
    }
  };

  const hasCustomSeparator = separator !== undefined && separator !== "";
  const lines = splitLinesPreserveEmpty(input).map((line) => {
    let prefix = "",
      suffix = "";
    if (preservePunctuation) {
      prefix = line.match(/^[\p{P}\s]+/u)?.[0] ?? "";
      line = line.slice(prefix.length);
      suffix = line.match(/[\p{P}\s]+$/u)?.[0] ?? "";
      line = line.slice(0, line.length - suffix.length);
      if (!line) return prefix + suffix;
    }
    if (hasCustomSeparator) {
      if (line === "") {
        return "";
      }
      const tokens = line.split(separator).map((token) => token.trim());
      tokens.sort(compareTokens);
      return prefix + tokens.join(separator) + suffix;
    }
    const trimmed = line.trim();
    if (trimmed === "") {
      return "";
    }
    const tokens = trimmed.split(/\s+/);
    tokens.sort(compareTokens);
    return prefix + tokens.join(" ") + suffix;
  });

  return joinLines(lines);
}
