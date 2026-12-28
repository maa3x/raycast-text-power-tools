import { countGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

function parseRfc4180Csv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else if (ch === "\r") {
        if (input[i + 1] === "\n") {
          i++;
        }
        field += " ";
      } else if (ch === "\n") {
        field += " ";
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.trim() === "") {
      field = "";
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r") {
      if (input[i + 1] === "\n") {
        i++;
      }
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error("Unclosed quoted field in CSV input.");
  }

  row.push(field.trim());
  rows.push(row);
  return rows;
}

export type TablePaddingMode = "padded" | "compact" | "markdown";

export function formatContentAsTable(
  input: string,
  splitChar: string,
  padAlignCharOrMode: boolean | TablePaddingMode,
): string {
  if (!splitChar) {
    throw new Error("Delimiter cannot be empty.");
  }
  const mode: TablePaddingMode =
    typeof padAlignCharOrMode === "string" ? padAlignCharOrMode : padAlignCharOrMode ? "padded" : "compact";

  if (input === "") {
    return "";
  }

  const rawRows: string[][] =
    splitChar === ","
      ? parseRfc4180Csv(input)
      : splitLinesPreserveEmpty(input).map((line) => line.split(splitChar).map((val) => val.trim()));

  const maxColumnLengths: number[] = [];
  const splitRows: Array<Array<{ text: string; width: number }>> = rawRows.map((cellsRaw) => {
    const cells = cellsRaw.map((raw) => {
      const text = mode === "markdown" ? raw.replace(/\|/g, "\\|") : raw;
      return { text, width: countGraphemes(text) };
    });
    for (let i = 0; i < cells.length; i++) {
      if (maxColumnLengths.length === i) {
        maxColumnLengths.push(cells[i].width);
      } else if (maxColumnLengths[i] < cells[i].width) {
        maxColumnLengths[i] = cells[i].width;
      }
    }
    return cells;
  });

  if (mode === "markdown") {
    const colWidths = maxColumnLengths.map((w) => Math.max(3, w));
    const numCols = colWidths.length;
    const formatMarkdownRow = (cells: Array<{ text: string; width: number }>): string => {
      const padded: string[] = [];
      for (let i = 0; i < numCols; i++) {
        const cell = cells[i] ?? { text: "", width: 0 };
        padded.push(`${cell.text}${" ".repeat(Math.max(0, colWidths[i] - cell.width))}`);
      }
      return `| ${padded.join(" | ")} |`;
    };
    const separatorRow = `| ${colWidths.map((w) => "-".repeat(w)).join(" | ")} |`;
    const outputLines = [formatMarkdownRow(splitRows[0]), separatorRow];
    for (let r = 1; r < splitRows.length; r++) {
      outputLines.push(formatMarkdownRow(splitRows[r]));
    }
    return joinLines(outputLines);
  }

  const shouldPadDelimiter = mode === "padded" && splitChar !== "\t";
  const separator = shouldPadDelimiter ? ` ${splitChar} ` : splitChar;
  const outputLines = splitRows.map((cells) => {
    const row = cells
      .map((cell, i) =>
        i < cells.length - 1 ? `${cell.text}${" ".repeat(Math.max(0, maxColumnLengths[i] - cell.width))}` : cell.text,
      )
      .join(separator);
    return shouldPadDelimiter && splitChar !== " " ? row.replace(/ +$/, "") : row;
  });

  return joinLines(outputLines);
}
