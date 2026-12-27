import { MAX_OUTPUT_CHARS, MAX_PAD_LENGTH } from "../params";
import { countGraphemes, segmentGraphemes } from "../text";
import { joinLines, splitLinesPreserveEmpty } from "../types";

function makePadGenerator(fillString: string): { pad: string; byteRatio: number; make: (needed: number) => string } {
  const pad = fillString || " ";
  const padGraphemes = segmentGraphemes(pad);
  const byteRatio = Math.max(1, Math.ceil(pad.length / padGraphemes.length));
  return {
    pad,
    byteRatio,
    make: (needed: number): string => {
      if (needed <= 0) {
        return "";
      }
      const fullRepeats = Math.floor(needed / padGraphemes.length);
      const remainder = needed % padGraphemes.length;
      return pad.repeat(fullRepeats) + (remainder > 0 ? padGraphemes.slice(0, remainder).join("") : "");
    },
  };
}

export function padLines(input: string, direction: "start" | "end", length: number, fillString: string): string {
  if (!Number.isFinite(length)) {
    throw new Error("The entered pad length is not a valid number.");
  }
  if (length < 0) {
    throw new Error("Pad length cannot be negative.");
  }
  if (length > MAX_PAD_LENGTH) {
    throw new Error(`Pad length cannot exceed ${MAX_PAD_LENGTH}.`);
  }
  const lines = splitLinesPreserveEmpty(input);
  const padGen = makePadGenerator(fillString);
  if (Math.max(length, 0) * lines.length * padGen.byteRatio > MAX_OUTPUT_CHARS) {
    throw new Error("Result would be too large to generate.");
  }
  return joinLines(
    lines.map((line) => {
      const needed = length - countGraphemes(line);
      if (needed <= 0) {
        return line;
      }
      const padding = padGen.make(needed);
      return direction === "start" ? `${padding}${line}` : `${line}${padding}`;
    }),
  );
}

export type PadEqualizeMode = "padStart" | "padEnd" | "equalizeLeft" | "equalizeRight" | "equalizeCenter";

export function padEqualizeLines(
  input: string,
  mode: PadEqualizeMode,
  length: number | undefined,
  fillString: string,
): string {
  if (mode === "padStart") {
    return padLines(input, "start", length ?? Number.NaN, fillString);
  }
  if (mode === "padEnd") {
    return padLines(input, "end", length ?? Number.NaN, fillString);
  }

  const lines = splitLinesPreserveEmpty(input);
  const widths = lines.map((line) => countGraphemes(line));
  const maxWidth = widths.reduce((max, w) => (w > max ? w : max), 0);
  if (maxWidth > MAX_PAD_LENGTH) {
    throw new Error(`Equalized line width cannot exceed ${MAX_PAD_LENGTH}.`);
  }
  const padGen = makePadGenerator(fillString);
  if (maxWidth * lines.length * padGen.byteRatio > MAX_OUTPUT_CHARS) {
    throw new Error("Result would be too large to generate.");
  }

  return joinLines(
    lines.map((line, i) => {
      const needed = maxWidth - widths[i];
      if (needed <= 0) {
        return line;
      }
      if (mode === "equalizeRight") {
        return `${padGen.make(needed)}${line}`;
      }
      if (mode === "equalizeCenter") {
        const leftNeeded = Math.floor(needed / 2);
        const rightNeeded = needed - leftNeeded;
        return `${padGen.make(leftNeeded)}${line}${padGen.make(rightNeeded)}`;
      }
      return `${line}${padGen.make(needed)}`;
    }),
  );
}

export function affixLines(input: string, prefix: string, suffix: string): string {
  return joinLines(splitLinesPreserveEmpty(input).map((line) => `${prefix}${line}${suffix}`));
}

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

export type ToggleQuotesBracketsMode =
  | "quotesSingleDouble"
  | "quotesCycle"
  | "bracketsRoundSquare"
  | "bracketsSquareCurly"
  | "bracketsRoundCurly"
  | "bracketsAngle";

const BRACKET_MAPS: Record<
  Exclude<ToggleQuotesBracketsMode, "quotesSingleDouble" | "quotesCycle">,
  Record<string, string>
> = {
  bracketsRoundSquare: { "(": "[", ")": "]", "[": "(", "]": ")" },
  bracketsSquareCurly: { "[": "{", "]": "}", "{": "[", "}": "]" },
  bracketsRoundCurly: { "(": "{", ")": "}", "{": "(", "}": ")" },
  bracketsAngle: { "<": "[", ">": "]", "[": "<", "]": ">" },
};

const QUOTE_NEXT_MAP: Record<"quotesSingleDouble" | "quotesCycle", Record<string, string>> = {
  quotesSingleDouble: { "'": '"', '"': "'" },
  quotesCycle: { "'": '"', '"': "`", "`": "'" },
};

function findClosingQuote(text: string, openIndex: number, quoteChar: string, allowMultiline: boolean): number {
  for (let i = openIndex + 1; i < text.length; i++) {
    const ch = text[i];
    if (!allowMultiline && (ch === "\n" || ch === "\r")) {
      return -1;
    }
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === quoteChar) {
      return i;
    }
  }
  return -1;
}

function transformQuotedBody(body: string, fromQuote: string, toQuote: string): string {
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\" && i + 1 < body.length) {
      const next = body[i + 1];
      if (next === fromQuote) {
        out += fromQuote;
      } else {
        out += ch + next;
      }
      i++;
      continue;
    }
    if (ch === toQuote) {
      out += `\\${toQuote}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function toggleQuotes(input: string, mode: "quotesSingleDouble" | "quotesCycle"): string {
  const nextMap = QUOTE_NEXT_MAP[mode];
  let out = "";
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < input.length) {
      out += ch + input[i + 1];
      i += 2;
      continue;
    }
    const targetQuote = nextMap[ch];
    if (targetQuote) {
      const allowMultiline = ch === "`";
      const closeIndex = findClosingQuote(input, i, ch, allowMultiline);
      if (closeIndex !== -1) {
        const body = input.slice(i + 1, closeIndex);
        out += targetQuote + transformQuotedBody(body, ch, targetQuote) + targetQuote;
        i = closeIndex + 1;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}

export function toggleQuotesBrackets(input: string, mode: ToggleQuotesBracketsMode): string {
  if (mode === "quotesSingleDouble" || mode === "quotesCycle") {
    return toggleQuotes(input, mode);
  }
  const map = BRACKET_MAPS[mode];
  let out = "";
  for (const ch of input) {
    out += map[ch] ?? ch;
  }
  return out;
}

export function alignToSeparator(
  input: string,
  separator: string,
  occurrence: "first" | "all" = "first",
  padding: "padded" | "compact" = "padded",
): string {
  if (!separator) {
    throw new Error("Separator cannot be empty.");
  }
  const lines = splitLinesPreserveEmpty(input);
  const preserveIndent = separator.trim() !== "";

  interface ParsedLine {
    raw: string;
    indent: string;
    parts: string[];
    widths: number[];
    effectiveFirstWidth: number;
  }

  const parsed: ParsedLine[] = lines.map((line) => {
    if (!line.includes(separator)) {
      return { raw: line, indent: "", parts: [], widths: [], effectiveFirstWidth: 0 };
    }
    let indent = "";
    let body = line;
    if (preserveIndent) {
      const match = /^([ \t]*)/.exec(line);
      indent = match ? match[1] : "";
      body = line.slice(indent.length);
    }
    if (!body.includes(separator)) {
      return { raw: line, indent: "", parts: [], widths: [], effectiveFirstWidth: 0 };
    }

    let parts: string[];
    if (occurrence === "first") {
      const idx = body.indexOf(separator);
      parts = [body.slice(0, idx).trimEnd(), body.slice(idx + separator.length).trimStart()];
    } else {
      const rawParts = body.split(separator);
      parts = rawParts.map((part, i) => {
        if (i === 0) {
          return part.trimEnd();
        }
        if (i === rawParts.length - 1) {
          return part.trimStart();
        }
        return part.trim();
      });
    }

    const widths = parts.map((p) => countGraphemes(p));
    const effectiveFirstWidth = countGraphemes(indent) + widths[0];
    return { raw: line, indent, parts, widths, effectiveFirstWidth };
  });

  const maxColWidths: number[] = [];
  for (const item of parsed) {
    if (item.parts.length === 0) {
      continue;
    }
    for (let i = 0; i < item.parts.length - 1; i++) {
      const w = i === 0 ? item.effectiveFirstWidth : item.widths[i];
      if (maxColWidths.length === i) {
        maxColWidths.push(w);
      } else if (w > maxColWidths[i]) {
        maxColWidths[i] = w;
      }
    }
  }

  const usePadSpaces = padding === "padded" && preserveIndent;

  return joinLines(
    parsed.map((item) => {
      if (item.parts.length === 0) {
        return item.raw;
      }
      let out = "";
      for (let i = 0; i < item.parts.length; i++) {
        const isLast = i === item.parts.length - 1;
        if (i === 0) {
          const pad = Math.max(0, maxColWidths[0] - item.effectiveFirstWidth);
          out += `${item.indent}${item.parts[0]}${" ".repeat(pad)}`;
        } else if (isLast) {
          if (usePadSpaces) {
            out += item.parts[i] === "" ? ` ${separator}` : ` ${separator} ${item.parts[i]}`;
          } else {
            out += `${separator}${item.parts[i]}`;
          }
        } else {
          const pad = Math.max(0, maxColWidths[i] - item.widths[i]);
          if (usePadSpaces) {
            out += ` ${separator} ${item.parts[i]}${" ".repeat(pad)}`;
          } else {
            out += `${separator}${item.parts[i]}${" ".repeat(pad)}`;
          }
        }
      }
      return out;
    }),
  );
}

export function joinEveryNLines(input: string, lineCount: number | null, joinString: string): string {
  const lines = splitLinesPreserveEmpty(input);
  if (lineCount === null || Number.isNaN(lineCount) || lineCount < 2) {
    return lines.join(joinString);
  }
  const result: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (i % lineCount === 0) {
      result.push(lines[i]);
    } else {
      result[result.length - 1] += joinString + lines[i];
    }
  }
  return joinLines(result);
}

export function splitLinesByString(input: string, splitString: string): string {
  if (!splitString) {
    throw new Error("Split string cannot be empty.");
  }
  const result: string[] = [];
  for (const line of splitLinesPreserveEmpty(input)) {
    result.push(...line.split(splitString));
  }
  return joinLines(result);
}
