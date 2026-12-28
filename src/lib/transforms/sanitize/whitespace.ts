import { joinLines, splitLinesPreserveEmpty } from "../../types";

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
  options: { type: "empty" | "blank"; onlySurplus: boolean; maxBlankLines?: number },
): string {
  if (
    options.maxBlankLines !== undefined &&
    (!Number.isInteger(options.maxBlankLines) || options.maxBlankLines < 0)
  ) {
    throw new Error("Max blank lines must be a non-negative integer.");
  }

  // maxBlankLines represents the maximum consecutive newline characters (e.g. 2 => 1 blank line kept).
  const keepCount = !options.onlySurplus
    ? 0
    : options.maxBlankLines === undefined
      ? 1
      : Math.max(0, options.maxBlankLines - 1);

  const result: string[] = [];
  let blankRun = 0;

  for (const line of splitLinesPreserveEmpty(input)) {
    const shouldRemove = options.type === "blank" ? !line || /^\s+$/.test(line) : !line;
    if (shouldRemove) {
      blankRun += 1;
      if (blankRun <= keepCount) {
        result.push(line);
      }
    } else {
      blankRun = 0;
      result.push(line);
    }
  }

  return joinLines(result);
}

export function cleanWhitespace(input: string, mode: CleanWhitespaceMode, maxBlankLines?: number): string {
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
      return withLineEndingPreserved(input, (t) =>
        removeEmptyOrBlankLines(t, { type: "empty", onlySurplus: true, maxBlankLines }),
      );
    case "removeBlankAll":
      return withLineEndingPreserved(input, (t) => removeEmptyOrBlankLines(t, { type: "blank", onlySurplus: false }));
    case "removeBlankSurplus":
      return withLineEndingPreserved(input, (t) =>
        removeEmptyOrBlankLines(t, { type: "blank", onlySurplus: true, maxBlankLines }),
      );
    case "collapseSpaces":
      return withLineEndingPreserved(input, replaceWhitespaceWithSingleSpace);
  }
}
