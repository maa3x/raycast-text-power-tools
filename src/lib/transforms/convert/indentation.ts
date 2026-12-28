import { ExecutionResult, joinLines, splitLinesPreserveEmpty } from "../../types";

export type IndentationMode = "tabsToSpaces" | "spacesToTabs" | "reindent";

function measureVisualColumns(leading: string, tabWidth: number): number {
  let col = 0;
  for (const ch of leading) {
    if (ch === "\t") {
      col += tabWidth - (col % tabWidth);
    } else {
      col += 1;
    }
  }
  return col;
}

export function convertIndentation(
  input: string,
  mode: IndentationMode,
  fromSize: number,
  toSize: number,
): ExecutionResult {
  if (!Number.isInteger(fromSize) || fromSize < 1 || fromSize > 64) {
    throw new Error("From Size must be an integer between 1 and 64.");
  }
  if (!Number.isInteger(toSize) || toSize < 1 || toSize > 64) {
    throw new Error("To Size must be an integer between 1 and 64.");
  }

  const lines = splitLinesPreserveEmpty(input);
  const outputLines = lines.map((line) => {
    const match = /^([ \t]*)(.*)$/.exec(line);
    if (!match || match[1].length === 0) {
      return line;
    }
    const leading = match[1];
    const rest = match[2];

    if (mode === "tabsToSpaces") {
      const cols = measureVisualColumns(leading, toSize);
      return `${" ".repeat(cols)}${rest}`;
    }

    if (mode === "spacesToTabs") {
      const cols = measureVisualColumns(leading, fromSize);
      const tabs = Math.floor(cols / fromSize);
      const spaces = cols % fromSize;
      return `${"\t".repeat(tabs)}${" ".repeat(spaces)}${rest}`;
    }

    const cols = measureVisualColumns(leading, fromSize);
    const levels = Math.floor(cols / fromSize);
    const remainder = cols % fromSize;
    return `${" ".repeat(levels * toSize + remainder)}${rest}`;
  });

  return { output: joinLines(outputLines) };
}
