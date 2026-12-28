import { segmentGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type TruncatePosition = "end" | "start" | "middle";
export type TruncateBoundary = "char" | "word";

function isWhitespaceGrapheme(grapheme: string): boolean {
  return /^\s+$/.test(grapheme);
}

function findWordEndBoundary(graphemes: readonly string[], limit: number): number {
  if (limit < graphemes.length && isWhitespaceGrapheme(graphemes[limit])) {
    let end = limit;
    while (end > 0 && isWhitespaceGrapheme(graphemes[end - 1])) {
      end -= 1;
    }
    return end;
  }
  let idx = limit;
  while (idx > 0 && !isWhitespaceGrapheme(graphemes[idx - 1])) {
    idx -= 1;
  }
  while (idx > 0 && isWhitespaceGrapheme(graphemes[idx - 1])) {
    idx -= 1;
  }
  return idx > 0 ? idx : limit;
}

function findWordStartBoundary(graphemes: readonly string[], startIndex: number): number {
  if (startIndex > 0 && isWhitespaceGrapheme(graphemes[startIndex - 1])) {
    let start = startIndex;
    while (start < graphemes.length && isWhitespaceGrapheme(graphemes[start])) {
      start += 1;
    }
    return start;
  }
  let idx = startIndex;
  while (idx < graphemes.length && !isWhitespaceGrapheme(graphemes[idx])) {
    idx += 1;
  }
  while (idx < graphemes.length && isWhitespaceGrapheme(graphemes[idx])) {
    idx += 1;
  }
  return idx < graphemes.length ? idx : startIndex;
}

export function truncateLines(
  input: string,
  maxLength: number,
  position: TruncatePosition,
  ellipsis = "...",
  boundary: TruncateBoundary = "char",
): string {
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
        const startIdx =
          boundary === "word" ? findWordStartBoundary(graphemes, graphemes.length - keep) : graphemes.length - keep;
        return `${ellipsis}${graphemes.slice(startIdx).join("")}`;
      }
      if (position === "middle") {
        const head = Math.ceil(keep / 2);
        const tail = keep - head;
        const headEnd = boundary === "word" ? findWordEndBoundary(graphemes, head) : head;
        const tailStart =
          tail > 0
            ? boundary === "word"
              ? findWordStartBoundary(graphemes, graphemes.length - tail)
              : graphemes.length - tail
            : graphemes.length;
        const tailStr = tailStart < graphemes.length ? graphemes.slice(tailStart).join("") : "";
        return `${graphemes.slice(0, headEnd).join("")}${ellipsis}${tailStr}`;
      }
      const endIdx = boundary === "word" ? findWordEndBoundary(graphemes, keep) : keep;
      return `${graphemes.slice(0, endIdx).join("")}${ellipsis}`;
    }),
  );
}
