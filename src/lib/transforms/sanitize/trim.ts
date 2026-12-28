import { joinLines, splitLinesPreserveEmpty } from "../../types";

function trimCustomChars(line: string, direction: "start" | "end" | "both", charSet: ReadonlySet<string>): string {
  const chars = Array.from(line);
  let start = 0;
  let end = chars.length;

  if (direction === "start" || direction === "both") {
    while (start < end && charSet.has(chars[start])) {
      start += 1;
    }
  }
  if (direction === "end" || direction === "both") {
    while (end > start && charSet.has(chars[end - 1])) {
      end -= 1;
    }
  }

  return chars.slice(start, end).join("");
}

export function trimLines(input: string, direction: "start" | "end" | "both", chars?: string): string {
  if (chars && chars.length > 0) {
    const charSet = new Set(Array.from(chars));
    return joinLines(splitLinesPreserveEmpty(input).map((line) => trimCustomChars(line, direction, charSet)));
  }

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
