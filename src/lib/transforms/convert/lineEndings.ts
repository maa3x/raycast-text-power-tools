import { ExecutionResult } from "../../types";

export type LineEndingTarget = "lf" | "crlf" | "cr";
export type TrailingNewlineMode = "preserve" | "ensure" | "strip";

export function convertLineEndings(
  input: string,
  target: LineEndingTarget,
  trailingNewline: TrailingNewlineMode = "preserve",
): ExecutionResult {
  const eol = target === "crlf" ? "\r\n" : target === "cr" ? "\r" : "\n";
  const label = target.toUpperCase();
  let converted = 0;

  const normalized = input.replace(/\r\n|\r|\n/g, (match) => {
    if (match !== eol) {
      converted++;
    }
    return "\n";
  });

  let output = target === "lf" ? normalized : normalized.replace(/\n/g, eol);

  if (trailingNewline === "ensure" && output.length > 0 && !output.endsWith(eol)) {
    output += eol;
  } else if (trailingNewline === "strip") {
    while (output.endsWith(eol)) {
      output = output.slice(0, -eol.length);
    }
  }

  const message =
    converted === 0
      ? `No line endings needed conversion (already ${label}).`
      : `Converted ${converted} line ending${converted === 1 ? "" : "s"} to ${label}.`;

  return { output, message };
}
