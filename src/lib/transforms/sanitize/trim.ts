import { joinLines, splitLinesPreserveEmpty } from "../../types";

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
