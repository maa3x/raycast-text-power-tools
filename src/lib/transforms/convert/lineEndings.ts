import { ExecutionResult } from "../../types";

export type LineEndingTarget = "lf" | "crlf" | "cr";

export function convertLineEndings(input: string, target: LineEndingTarget): ExecutionResult {
  const eol = target === "crlf" ? "\r\n" : target === "cr" ? "\r" : "\n";
  const label = target.toUpperCase();
  let converted = 0;

  const normalized = input.replace(/\r\n|\r|\n/g, (match) => {
    if (match !== eol) {
      converted++;
    }
    return "\n";
  });

  const output = target === "lf" ? normalized : normalized.replace(/\n/g, eol);
  const message =
    converted === 0
      ? `No line endings needed conversion (already ${label}).`
      : `Converted ${converted} line ending${converted === 1 ? "" : "s"} to ${label}.`;

  return { output, message };
}
