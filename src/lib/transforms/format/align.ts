import { countGraphemes } from "../../text";
import { joinLines, splitLinesPreserveEmpty } from "../../types";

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
