import { segmentGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

export type TruncatePosition = "end" | "start" | "middle";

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
